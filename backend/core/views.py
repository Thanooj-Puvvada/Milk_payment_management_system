import base64
import csv
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta
from io import BytesIO, StringIO

from django.contrib.auth import authenticate
from django.db import transaction
from django.db.models import Avg, Sum
from django.http import HttpResponse, JsonResponse
from django.template.loader import render_to_string
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from xhtml2pdf import pisa

from .models import AdvanceEntry, Customer, Distributor, PaymentRecord, RateConfig, Supplier


# ---------------------------------------------------------------------------
# Shared Helpers
# ---------------------------------------------------------------------------


def _parse_date_range(data):
    """Parse and validate start_date <= end_date from request payload."""
    try:
        start_date = datetime.strptime(data.get("start_date", ""), "%Y-%m-%d").date()
        end_date = datetime.strptime(data.get("end_date", ""), "%Y-%m-%d").date()
    except ValueError:
        return None, None, "Valid start_date and end_date (YYYY-MM-DD) are required."

    if end_date < start_date:
        return None, None, "End date must be on or after start date."
    return start_date, end_date, None


def _normalize_phone(phone, default_country_code="91"):
    """Normalize phone number digits for wa.me links and E.164 SMS."""
    digits = re.sub(r"\D", "", phone or "")
    if not digits:
        return ""
    if len(digits) == 10:
        return f"{default_country_code}{digits}"
    return digits


def _build_payment_message(customer, role, start_date, end_date, summary, config):
    """Format a clear, customer-facing payment summary message."""
    role_label = "Supplier" if role == "supplier" else "Distributor"
    action_note = (
        "Net payable to you" if role == "supplier" else "Net billing amount"
    )
    advance_line = (
        f"Less Advances/Deductions: -{config.currency_symbol}{summary['total_advances']:.2f}\n"
        if summary.get("total_advances", 0) > 0
        else ""
    )
    return (
        f"Hello {customer.name},\n"
        f"{config.business_name} - {role_label} Statement\n"
        f"Customer ID: {customer.unique_id}\n"
        f"Period: {start_date} to {end_date}\n"
        f"AM Total: {summary['total_am_liters']:.1f} L ({config.currency_symbol}{summary['total_am_amount']:.2f})\n"
        f"PM Total: {summary['total_pm_liters']:.1f} L ({config.currency_symbol}{summary['total_pm_amount']:.2f})\n"
        f"Gross Total: {config.currency_symbol}{summary['grand_total']:.2f}\n"
        f"{advance_line}"
        f"{action_note}: {config.currency_symbol}{summary['net_payable']:.2f}\n"
        f"Thank you!"
    )


def _build_whatsapp_url(phone, message_text):
    normalized = _normalize_phone(phone)
    if not normalized:
        return ""
    return f"https://wa.me/{normalized}?text={urllib.parse.quote(message_text)}"


def _twilio_is_configured():
    return bool(
        os.environ.get("TWILIO_ACCOUNT_SID")
        and os.environ.get("TWILIO_AUTH_TOKEN")
        and (os.environ.get("TWILIO_FROM_NUMBER") or os.environ.get("TWILIO_WHATSAPP_FROM"))
    )


def _send_twilio_message(phone, message_text):
    """Send SMS or WhatsApp via Twilio REST API if env credentials are configured."""
    sid = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
    token = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
    whatsapp_from = os.environ.get("TWILIO_WHATSAPP_FROM", "").strip()
    sms_from = os.environ.get("TWILIO_FROM_NUMBER", "").strip()

    if not (sid and token and (whatsapp_from or sms_from)):
        return {"sent": False, "reason": "Twilio credentials not configured"}

    normalized = _normalize_phone(phone)
    if not normalized:
        return {"sent": False, "reason": "Customer phone number is invalid"}

    if whatsapp_from:
        from_val = (
            whatsapp_from
            if whatsapp_from.startswith("whatsapp:")
            else f"whatsapp:{whatsapp_from}"
        )
        to_val = f"whatsapp:+{normalized}"
        channel = "twilio_whatsapp"
    else:
        from_val = sms_from
        to_val = f"+{normalized}"
        channel = "twilio_sms"

    url = f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"
    body = urllib.parse.urlencode(
        {"From": from_val, "To": to_val, "Body": message_text}
    ).encode("utf-8")
    auth_header = base64.b64encode(f"{sid}:{token}".encode("utf-8")).decode("ascii")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Authorization": f"Basic {auth_header}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return {"sent": resp.status in (200, 201), "channel": channel}
    except urllib.error.URLError as exc:
        return {"sent": False, "reason": str(exc)}


def _upsert_collection_entry(model, label, data):
    """Create or update a Supplier/Distributor entry with duplicate protection."""
    required = ["unique_id", "date", "session", "fat_percentage", "quantity"]
    for field in required:
        if field not in data or data[field] in ("", None):
            return JsonResponse({"error": f"{field} is required"}, status=400)

    try:
        customer = Customer.objects.get(unique_id=str(data["unique_id"]).strip())
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)

    session = data["session"]
    if session not in ("AM", "PM"):
        return JsonResponse({"error": "Session must be either AM or PM"}, status=400)

    try:
        entry_date = datetime.strptime(str(data["date"]), "%Y-%m-%d").date()
        quantity = float(data["quantity"])
        fat_percentage = float(data["fat_percentage"])
    except (ValueError, TypeError):
        return JsonResponse(
            {"error": "Invalid date, quantity, or fat_percentage value"}, status=400
        )

    if quantity <= 0 or fat_percentage <= 0:
        return JsonResponse(
            {"error": "Quantity and fat percentage must be greater than zero"},
            status=400,
        )

    update_existing = bool(data.get("update_existing", False))
    existing = model.objects.filter(
        customer=customer, date=entry_date, session=session
    ).first()

    if existing and not update_existing:
        return JsonResponse(
            {
                "error": (
                    f"A {label.lower()} entry already exists for {customer.unique_id} "
                    f"on {entry_date} ({session})."
                ),
                "duplicate": True,
                "existing": {
                    "quantity": existing.quantity,
                    "fat_percentage": existing.fat_percentage,
                },
            },
            status=409,
        )

    if existing:
        existing.quantity = quantity
        existing.fat_percentage = fat_percentage
        existing.save(update_fields=["quantity", "fat_percentage"])
        return JsonResponse({"message": f"{label} entry updated successfully"})

    model.objects.create(
        customer=customer,
        date=entry_date,
        session=session,
        quantity=quantity,
        fat_percentage=fat_percentage,
    )
    return JsonResponse({"message": f"{label} added successfully"})


def _remove_collection_entry(model, label, data):
    """Remove a Supplier/Distributor entry matching customer, date, and session."""
    unique_id = str(data.get("unique_id", "")).strip()
    session = data.get("session")
    try:
        entry_date = datetime.strptime(str(data.get("date", "")), "%Y-%m-%d").date()
    except ValueError:
        return JsonResponse({"error": "Valid date (YYYY-MM-DD) is required"}, status=400)

    try:
        customer = Customer.objects.get(unique_id=unique_id)
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)

    deleted_count, _ = model.objects.filter(
        customer=customer, date=entry_date, session=session
    ).delete()
    if deleted_count == 0:
        return JsonResponse(
            {"error": f"No {label.lower()} records found for given details"},
            status=404,
        )
    return JsonResponse(
        {"message": f"{deleted_count} {label.lower()} record(s) removed successfully"}
    )


def _compute_payment_summary(customer, role, start_date, end_date, rate_override=None):
    """Compute day-by-day AM/PM amounts and totals for a supplier or distributor."""
    config = RateConfig.get_active()
    default_rate = (
        config.supplier_rate_per_fat
        if role == "supplier"
        else config.distributor_rate_per_fat
    )
    if rate_override not in (None, ""):
        rate_per_fat = float(rate_override)
    else:
        rate_per_fat = float(default_rate)

    model = Supplier if role == "supplier" else Distributor
    entries = model.objects.filter(
        customer=customer, date__range=[start_date, end_date]
    )
    by_key = {(e.date, e.session): e for e in entries}

    rows = []
    total_am_amount = 0.0
    total_pm_amount = 0.0
    total_am_liters = 0.0
    total_pm_liters = 0.0

    current_date = start_date
    while current_date <= end_date:
        am_entry = by_key.get((current_date, "AM"))
        pm_entry = by_key.get((current_date, "PM"))

        am_amount = (
            round(rate_per_fat * am_entry.quantity * am_entry.fat_percentage, 2)
            if am_entry
            else 0.0
        )
        pm_amount = (
            round(rate_per_fat * pm_entry.quantity * pm_entry.fat_percentage, 2)
            if pm_entry
            else 0.0
        )

        if am_entry:
            total_am_liters += am_entry.quantity
        if pm_entry:
            total_pm_liters += pm_entry.quantity

        rows.append(
            {
                "date": str(current_date),
                "am": {
                    "quantity": am_entry.quantity if am_entry else "-",
                    "fat": am_entry.fat_percentage if am_entry else "-",
                    "amount": am_amount,
                },
                "pm": {
                    "quantity": pm_entry.quantity if pm_entry else "-",
                    "fat": pm_entry.fat_percentage if pm_entry else "-",
                    "amount": pm_amount,
                },
            }
        )

        total_am_amount += am_amount
        total_pm_amount += pm_amount
        current_date += timedelta(days=1)

    total_am_amount = round(total_am_amount, 2)
    total_pm_amount = round(total_pm_amount, 2)
    grand_total = round(total_am_amount + total_pm_amount, 2)

    advance_rows = list(
        AdvanceEntry.objects.filter(
            customer=customer, role=role, date__range=[start_date, end_date]
        )
        .order_by("date", "id")
        .values("id", "date", "amount", "note")
    )
    total_advances = round(sum(a["amount"] for a in advance_rows), 2)
    for a in advance_rows:
        a["date"] = str(a["date"])
    net_payable = round(grand_total - total_advances, 2)

    return {
        "payment_data": rows,
        "total_am_liters": round(total_am_liters, 2),
        "total_pm_liters": round(total_pm_liters, 2),
        "total_am_amount": total_am_amount,
        "total_pm_amount": total_pm_amount,
        "grand_total": grand_total,
        "advances": advance_rows,
        "total_advances": total_advances,
        "net_payable": net_payable,
        "rate_per_fat": rate_per_fat,
        "currency_symbol": config.currency_symbol,
        "business_name": config.business_name,
    }


def _render_payment_pdf(customer, role, start_date, end_date, rate_override=None):
    summary = _compute_payment_summary(
        customer, role, start_date, end_date, rate_override=rate_override
    )
    template_name = (
        "supplier_payment_template.html"
        if role == "supplier"
        else "distributor_payment_template.html"
    )
    html = render_to_string(
        template_name,
        {
            "customer_unique_id": customer.unique_id,
            "customer_name": customer.name,
            "start_date": start_date,
            "end_date": end_date,
            **summary,
        },
    )
    buffer = BytesIO()
    pisa_status = pisa.CreatePDF(html, dest=buffer)
    if pisa_status.err:
        return JsonResponse({"error": "PDF generation failed"}, status=500)

    buffer.seek(0)
    response = HttpResponse(buffer, content_type="application/pdf")
    response["Content-Disposition"] = (
        f'attachment; filename="{role}_payment_{customer.unique_id}.pdf"'
    )
    return response


def _serialize_payment_record(record, config=None):
    config = config or RateConfig.get_active()
    net_amount = (
        record.net_total
        if (record.net_total or record.advance_deducted)
        else record.grand_total
    )
    advance_line = (
        f"Advances Deducted: -{config.currency_symbol}{record.advance_deducted:.2f}\n"
        if record.advance_deducted > 0
        else ""
    )
    msg = (
        f"Hello {record.customer.name},\n"
        f"{config.business_name} - {record.role.title()} Statement\n"
        f"Customer ID: {record.customer.unique_id}\n"
        f"Period: {record.start_date} to {record.end_date}\n"
        f"Gross Amount: {config.currency_symbol}{record.grand_total:.2f}\n"
        f"{advance_line}"
        f"Net Payable: {config.currency_symbol}{net_amount:.2f}\n"
        f"Status: {record.status.upper()}\n"
        f"Thank you!"
    )
    return {
        "id": record.id,
        "unique_id": record.customer.unique_id,
        "customer_name": record.customer.name,
        "phone": record.customer.phone,
        "role": record.role,
        "start_date": str(record.start_date),
        "end_date": str(record.end_date),
        "rate_per_fat": record.rate_per_fat,
        "total_am_amount": record.total_am_amount,
        "total_pm_amount": record.total_pm_amount,
        "grand_total": record.grand_total,
        "advance_deducted": record.advance_deducted,
        "net_total": net_amount,
        "status": record.status,
        "message_delivered": record.message_delivered,
        "delivery_channel": record.delivery_channel,
        "created_at": record.created_at.isoformat(),
        "paid_at": record.paid_at.isoformat() if record.paid_at else None,
        "message_text": msg,
        "whatsapp_url": _build_whatsapp_url(record.customer.phone, msg),
    }


# ---------------------------------------------------------------------------
# Authentication
# ---------------------------------------------------------------------------


@api_view(["POST"])
@permission_classes([AllowAny])
def auth_login(request):
    username = str(request.data.get("username", "")).strip()
    password = str(request.data.get("password", ""))
    user = authenticate(username=username, password=password)
    if user is None or not user.is_active:
        return JsonResponse({"error": "Invalid username or password"}, status=401)
    token, _ = Token.objects.get_or_create(user=user)
    return JsonResponse({"token": token.key, "username": user.username})


@api_view(["POST"])
def auth_logout(request):
    Token.objects.filter(user=request.user).delete()
    return JsonResponse({"message": "Signed out successfully"})


@api_view(["GET"])
def auth_me(request):
    return JsonResponse({"username": request.user.username})


@api_view(["POST"])
def auth_change_password(request):
    current_password = str(request.data.get("current_password", ""))
    new_password = str(request.data.get("new_password", ""))

    if not request.user.check_password(current_password):
        return JsonResponse({"error": "Current password is incorrect"}, status=400)
    if len(new_password) < 6:
        return JsonResponse(
            {"error": "New password must be at least 6 characters"}, status=400
        )

    request.user.set_password(new_password)
    request.user.save()
    Token.objects.filter(user=request.user).delete()
    new_token = Token.objects.create(user=request.user)
    return JsonResponse(
        {"message": "Password updated successfully", "token": new_token.key}
    )


# ---------------------------------------------------------------------------
# Customer CRUD
# ---------------------------------------------------------------------------


@api_view(["POST"])
def add_customer(request):
    data = request.data
    unique_id = str(data.get("unique_id", "")).strip()
    name = str(data.get("name", "")).strip()
    phone = str(data.get("phone", "")).strip()

    if not (unique_id and name and phone):
        return JsonResponse(
            {"error": "unique_id, name, and phone are required"}, status=400
        )
    if Customer.objects.filter(unique_id=unique_id).exists():
        return JsonResponse(
            {"error": f"Customer with unique_id {unique_id} already exists."},
            status=400,
        )

    Customer.objects.create(unique_id=unique_id, name=name, phone=phone)
    return JsonResponse({"message": "Customer added successfully"})


@api_view(["POST"])
def update_customer(request):
    data = request.data
    unique_id = str(data.get("unique_id", "")).strip()
    name = str(data.get("name", "")).strip()
    phone = str(data.get("phone", "")).strip()

    if not (unique_id and name and phone):
        return JsonResponse(
            {"error": "unique_id, name, and phone are required"}, status=400
        )
    try:
        customer = Customer.objects.get(unique_id=unique_id)
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)

    customer.name = name
    customer.phone = phone
    customer.save(update_fields=["name", "phone"])
    return JsonResponse({"message": "Customer updated successfully"})


@api_view(["POST"])
def remove_customer(request):
    customer_id = str(request.data.get("unique_id", "")).strip()
    try:
        customer = Customer.objects.get(unique_id=customer_id)
        customer.delete()
        return JsonResponse({"message": "Customer removed successfully"})
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)


@api_view(["GET"])
def view_all_customers(request):
    customers = list(
        Customer.objects.all().order_by("unique_id").values("unique_id", "name", "phone")
    )
    return JsonResponse({"customers": customers})


@api_view(["GET"])
def get_customer_by_unique_id(request, unique_id):
    try:
        customer = Customer.objects.get(unique_id=unique_id)
        return JsonResponse({"customer": customer.name, "phone": customer.phone})
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)


# ---------------------------------------------------------------------------
# Supplier & Distributor Collection Entries
# ---------------------------------------------------------------------------


@api_view(["POST"])
def add_supplier(request):
    return _upsert_collection_entry(Supplier, "Supplier", request.data)


@api_view(["POST"])
def add_distributor(request):
    return _upsert_collection_entry(Distributor, "Distributor", request.data)


@api_view(["POST"])
def remove_supplier_details(request):
    return _remove_collection_entry(Supplier, "Supplier", request.data)


@api_view(["POST"])
def remove_distributor_details(request):
    return _remove_collection_entry(Distributor, "Distributor", request.data)


# ---------------------------------------------------------------------------
# Payments, Previews, PDFs & Direct End-User Messaging
# ---------------------------------------------------------------------------


@api_view(["POST"])
def preview_payment(request):
    data = request.data
    unique_id = str(data.get("unique_id", "")).strip()
    role = data.get("role") or data.get("type")
    if role not in ("supplier", "distributor"):
        return JsonResponse(
            {"error": "role must be 'supplier' or 'distributor'"}, status=400
        )

    start_date, end_date, err = _parse_date_range(data)
    if err:
        return JsonResponse({"error": err}, status=400)

    try:
        customer = Customer.objects.get(unique_id=unique_id)
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)

    try:
        summary = _compute_payment_summary(
            customer, role, start_date, end_date, rate_override=data.get("rate_per_fat")
        )
    except (ValueError, TypeError):
        return JsonResponse({"error": "Invalid rate_per_fat value"}, status=400)

    config = RateConfig.get_active()
    message_text = _build_payment_message(
        customer, role, start_date, end_date, summary, config
    )
    existing_paid = PaymentRecord.objects.filter(
        customer=customer,
        role=role,
        status="paid",
        start_date__lte=end_date,
        end_date__gte=start_date,
    ).exists()

    return JsonResponse(
        {
            "unique_id": customer.unique_id,
            "customer_name": customer.name,
            "phone": customer.phone,
            "role": role,
            "start_date": str(start_date),
            "end_date": str(end_date),
            "message_text": message_text,
            "whatsapp_url": _build_whatsapp_url(customer.phone, message_text),
            "twilio_configured": _twilio_is_configured(),
            "overlapping_paid_exists": existing_paid,
            **summary,
        }
    )


@api_view(["POST"])
def generate_supplier_payment(request):
    data = request.data
    start_date, end_date, err = _parse_date_range(data)
    if err:
        return JsonResponse({"error": err}, status=400)
    try:
        customer = Customer.objects.get(unique_id=str(data.get("unique_id", "")).strip())
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)
    return _render_payment_pdf(
        customer, "supplier", start_date, end_date, rate_override=data.get("rate_per_fat")
    )


@api_view(["POST"])
def generate_distributor_payment(request):
    data = request.data
    start_date, end_date, err = _parse_date_range(data)
    if err:
        return JsonResponse({"error": err}, status=400)
    try:
        customer = Customer.objects.get(unique_id=str(data.get("unique_id", "")).strip())
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)
    return _render_payment_pdf(
        customer,
        "distributor",
        start_date,
        end_date,
        rate_override=data.get("rate_per_fat"),
    )


@api_view(["GET"])
def payment_records_list(request):
    config = RateConfig.get_active()
    records = PaymentRecord.objects.select_related("customer").all()[:100]
    return JsonResponse(
        {
            "payments": [_serialize_payment_record(r, config) for r in records],
            "twilio_configured": _twilio_is_configured(),
        }
    )


@api_view(["POST"])
def save_payment_record(request):
    data = request.data
    unique_id = str(data.get("unique_id", "")).strip()
    role = data.get("role") or data.get("type")
    if role not in ("supplier", "distributor"):
        return JsonResponse(
            {"error": "role must be 'supplier' or 'distributor'"}, status=400
        )

    start_date, end_date, err = _parse_date_range(data)
    if err:
        return JsonResponse({"error": err}, status=400)

    try:
        customer = Customer.objects.get(unique_id=unique_id)
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)

    summary = _compute_payment_summary(
        customer, role, start_date, end_date, rate_override=data.get("rate_per_fat")
    )
    status_val = data.get("status", "pending")
    if status_val not in ("pending", "paid"):
        status_val = "pending"

    record = PaymentRecord.objects.create(
        customer=customer,
        role=role,
        start_date=start_date,
        end_date=end_date,
        rate_per_fat=summary["rate_per_fat"],
        total_am_amount=summary["total_am_amount"],
        total_pm_amount=summary["total_pm_amount"],
        grand_total=summary["grand_total"],
        advance_deducted=summary["total_advances"],
        net_total=summary["net_payable"],
        status=status_val,
        paid_at=timezone.now() if status_val == "paid" else None,
    )

    delivery_result = None
    if data.get("send_sms"):
        config = RateConfig.get_active()
        msg = _build_payment_message(
            customer, role, start_date, end_date, summary, config
        )
        delivery_result = _send_twilio_message(customer.phone, msg)
        if delivery_result.get("sent"):
            record.message_delivered = True
            record.delivery_channel = delivery_result.get("channel", "twilio_sms")
            record.save(update_fields=["message_delivered", "delivery_channel"])

    return JsonResponse(
        {
            "message": "Payment record saved.",
            "payment": _serialize_payment_record(record),
            "delivery": delivery_result,
        }
    )


@api_view(["POST"])
def mark_payment_paid(request, payment_id):
    try:
        record = PaymentRecord.objects.select_related("customer").get(pk=payment_id)
    except PaymentRecord.DoesNotExist:
        return JsonResponse({"error": "Payment record not found"}, status=404)

    record.status = "paid"
    record.paid_at = timezone.now()
    record.save(update_fields=["status", "paid_at"])
    return JsonResponse(
        {
            "message": "Payment marked as paid.",
            "payment": _serialize_payment_record(record),
        }
    )


@api_view(["POST"])
def deliver_payment_message(request, payment_id):
    try:
        record = PaymentRecord.objects.select_related("customer").get(pk=payment_id)
    except PaymentRecord.DoesNotExist:
        return JsonResponse({"error": "Payment record not found"}, status=404)

    serialized = _serialize_payment_record(record)
    channel = request.data.get("channel", "auto")

    if channel in ("auto", "twilio") and _twilio_is_configured():
        result = _send_twilio_message(record.customer.phone, serialized["message_text"])
        if result.get("sent"):
            record.message_delivered = True
            record.delivery_channel = result.get("channel", "twilio_sms")
            record.save(update_fields=["message_delivered", "delivery_channel"])
            return JsonResponse(
                {
                    "message": f"Payment message delivered via {record.delivery_channel}.",
                    "sent_automatically": True,
                    "payment": _serialize_payment_record(record),
                }
            )
        if channel == "twilio":
            return JsonResponse(
                {"error": result.get("reason", "Twilio delivery failed")}, status=502
            )

    record.message_delivered = True
    record.delivery_channel = "whatsapp_link"
    record.save(update_fields=["message_delivered", "delivery_channel"])
    return JsonResponse(
        {
            "message": "WhatsApp payment message prepared for customer.",
            "sent_automatically": False,
            "whatsapp_url": serialized["whatsapp_url"],
            "message_text": serialized["message_text"],
            "payment": _serialize_payment_record(record),
        }
    )


# ---------------------------------------------------------------------------
# View Details, CSV Export, Dashboard & Rate Settings
# ---------------------------------------------------------------------------


@api_view(["POST"])
def view_details_by_id(request):
    data = request.data
    customer_unique_id = str(data.get("unique_id", "")).strip()
    start_date, end_date, err = _parse_date_range(data)
    if err:
        return JsonResponse({"error": err}, status=400)

    suppliers = Supplier.objects.filter(
        customer__unique_id=customer_unique_id, date__range=[start_date, end_date]
    )
    distributors = Distributor.objects.filter(
        customer__unique_id=customer_unique_id, date__range=[start_date, end_date]
    )

    sup_map = {(e.date, e.session): e for e in suppliers}
    dist_map = {(e.date, e.session): e for e in distributors}

    supplier_data = []
    distributor_data = []
    current_date = start_date
    while current_date <= end_date:
        am_s = sup_map.get((current_date, "AM"))
        pm_s = sup_map.get((current_date, "PM"))
        supplier_data.append(
            {
                "date": current_date,
                "am_quantity": am_s.quantity if am_s else 0,
                "am_fat": am_s.fat_percentage if am_s else 0,
                "pm_quantity": pm_s.quantity if pm_s else 0,
                "pm_fat": pm_s.fat_percentage if pm_s else 0,
            }
        )
        am_d = dist_map.get((current_date, "AM"))
        pm_d = dist_map.get((current_date, "PM"))
        distributor_data.append(
            {
                "date": current_date,
                "am_quantity": am_d.quantity if am_d else 0,
                "am_fat": am_d.fat_percentage if am_d else 0,
                "pm_quantity": pm_d.quantity if pm_d else 0,
                "pm_fat": pm_d.fat_percentage if pm_d else 0,
            }
        )
        current_date += timedelta(days=1)

    html = render_to_string(
        "view_details_by_id_template.html",
        {
            "customer_unique_id": customer_unique_id,
            "start_date": start_date,
            "end_date": end_date,
            "supplier_data": supplier_data,
            "distributor_data": distributor_data,
        },
    )
    return JsonResponse({"html": html})


@api_view(["POST"])
def view_details_by_session(request):
    data = request.data
    try:
        target_date = datetime.strptime(str(data.get("date", "")), "%Y-%m-%d").date()
    except ValueError:
        return JsonResponse({"error": "Valid date (YYYY-MM-DD) is required"}, status=400)

    session = data.get("session")
    if session not in ("AM", "PM"):
        return JsonResponse({"error": "Session must be AM or PM"}, status=400)

    suppliers = Supplier.objects.filter(date=target_date, session=session).select_related("customer")
    distributors = Distributor.objects.filter(date=target_date, session=session).select_related("customer")

    supplier_records = [
        {
            "unique_id": e.customer.unique_id,
            "quantity": e.quantity,
            "fat": e.fat_percentage,
        }
        for e in suppliers
    ]
    distributor_records = [
        {
            "unique_id": e.customer.unique_id,
            "quantity": e.quantity,
            "fat": e.fat_percentage,
        }
        for e in distributors
    ]

    html = render_to_string(
        "view_details_by_session_template.html",
        {
            "date": target_date,
            "session": session,
            "supplier_records": supplier_records,
            "distributor_records": distributor_records,
        },
    )
    return JsonResponse({"html": html})


@api_view(["GET"])
def export_records_csv(request):
    unique_id = request.GET.get("unique_id", "").strip()
    start_str = request.GET.get("start_date", "").strip()
    end_str = request.GET.get("end_date", "").strip()

    sup_qs = Supplier.objects.select_related("customer").all()
    dist_qs = Distributor.objects.select_related("customer").all()

    if unique_id:
        sup_qs = sup_qs.filter(customer__unique_id=unique_id)
        dist_qs = dist_qs.filter(customer__unique_id=unique_id)

    if start_str and end_str:
        try:
            s_date = datetime.strptime(start_str, "%Y-%m-%d").date()
            e_date = datetime.strptime(end_str, "%Y-%m-%d").date()
            sup_qs = sup_qs.filter(date__range=[s_date, e_date])
            dist_qs = dist_qs.filter(date__range=[s_date, e_date])
        except ValueError:
            return JsonResponse({"error": "Invalid date format"}, status=400)

    csv_buf = StringIO()
    writer = csv.writer(csv_buf)
    writer.writerow(["Type", "Customer ID", "Customer Name", "Date", "Session", "Quantity (L)", "Fat (%)"])
    for row in sup_qs.order_by("-date", "session"):
        writer.writerow(["Supplier", row.customer.unique_id, row.customer.name, row.date, row.session, row.quantity, row.fat_percentage])
    for row in dist_qs.order_by("-date", "session"):
        writer.writerow(["Distributor", row.customer.unique_id, row.customer.name, row.date, row.session, row.quantity, row.fat_percentage])

    resp = HttpResponse(csv_buf.getvalue(), content_type="text/csv")
    resp["Content-Disposition"] = 'attachment; filename="milk_records.csv"'
    return resp


@api_view(["GET"])
def dashboard_summary(request):
    today = timezone.localdate()
    week_start = today - timedelta(days=6)
    config = RateConfig.get_active()

    sup_rate = config.supplier_rate_per_fat
    dist_rate = config.distributor_rate_per_fat

    week_suppliers = Supplier.objects.filter(date__range=[week_start, today])
    week_distributors = Distributor.objects.filter(date__range=[week_start, today])

    daily_map = {}
    for offset in range(7):
        d = week_start + timedelta(days=offset)
        daily_map[d] = {
            "date": str(d),
            "label": d.strftime("%d %b"),
            "supplier_liters": 0.0,
            "distributor_liters": 0.0,
            "supplier_cost": 0.0,
            "distributor_revenue": 0.0,
            "margin": 0.0,
        }

    for e in week_suppliers:
        bucket = daily_map.get(e.date)
        if bucket:
            bucket["supplier_liters"] += e.quantity
            bucket["supplier_cost"] += sup_rate * e.quantity * e.fat_percentage

    for e in week_distributors:
        bucket = daily_map.get(e.date)
        if bucket:
            bucket["distributor_liters"] += e.quantity
            bucket["distributor_revenue"] += dist_rate * e.quantity * e.fat_percentage

    daily_trend = []
    week_sup_liters = 0.0
    week_dist_liters = 0.0
    week_sup_cost = 0.0
    week_dist_rev = 0.0

    for offset in range(7):
        d = week_start + timedelta(days=offset)
        b = daily_map[d]
        b["supplier_liters"] = round(b["supplier_liters"], 2)
        b["distributor_liters"] = round(b["distributor_liters"], 2)
        b["supplier_cost"] = round(b["supplier_cost"], 2)
        b["distributor_revenue"] = round(b["distributor_revenue"], 2)
        b["margin"] = round(b["distributor_revenue"] - b["supplier_cost"], 2)
        daily_trend.append(b)
        week_sup_liters += b["supplier_liters"]
        week_dist_liters += b["distributor_liters"]
        week_sup_cost += b["supplier_cost"]
        week_dist_rev += b["distributor_revenue"]

    today_bucket = daily_map[today]
    today_sup_avg = Supplier.objects.filter(date=today).aggregate(avg_fat=Avg("fat_percentage"))
    pending_qs = PaymentRecord.objects.filter(status="pending").aggregate(
        total_amt=Sum("net_total"), gross_amt=Sum("grand_total")
    )
    pending_total = pending_qs["total_amt"]
    if pending_total is None:
        pending_total = pending_qs["gross_amt"] or 0.0

    recent_sup = [
        {
            "type": "Supplier",
            "unique_id": e.customer.unique_id,
            "customer_name": e.customer.name,
            "date": str(e.date),
            "session": e.session,
            "quantity": e.quantity,
            "fat_percentage": e.fat_percentage,
        }
        for e in Supplier.objects.select_related("customer").order_by("-date", "-entry_id")[:5]
    ]
    recent_dist = [
        {
            "type": "Distributor",
            "unique_id": e.customer.unique_id,
            "customer_name": e.customer.name,
            "date": str(e.date),
            "session": e.session,
            "quantity": e.quantity,
            "fat_percentage": e.fat_percentage,
        }
        for e in Distributor.objects.select_related("customer").order_by("-date", "-entry_id")[:5]
    ]
    recent_entries = sorted(
        recent_sup + recent_dist, key=lambda x: x["date"], reverse=True
    )[:6]

    return JsonResponse(
        {
            "customer_count": Customer.objects.count(),
            "today_date": str(today),
            "today_supplier_liters": today_bucket["supplier_liters"],
            "today_distributor_liters": today_bucket["distributor_liters"],
            "today_supplier_cost": today_bucket["supplier_cost"],
            "today_distributor_revenue": today_bucket["distributor_revenue"],
            "today_margin": today_bucket["margin"],
            "today_avg_fat": round(today_sup_avg["avg_fat"] or 0.0, 2),
            "week_supplier_liters": round(week_sup_liters, 2),
            "week_distributor_liters": round(week_dist_liters, 2),
            "week_supplier_cost": round(week_sup_cost, 2),
            "week_distributor_revenue": round(week_dist_rev, 2),
            "week_margin": round(week_dist_rev - week_sup_cost, 2),
            "daily_trend": daily_trend,
            "pending_payments_count": PaymentRecord.objects.filter(status="pending").count(),
            "pending_payments_total": round(pending_total or 0.0, 2),
            "rates": {
                "supplier_rate_per_fat": config.supplier_rate_per_fat,
                "distributor_rate_per_fat": config.distributor_rate_per_fat,
                "currency_symbol": config.currency_symbol,
                "business_name": config.business_name,
            },
            "recent_entries": recent_entries,
        }
    )


# ---------------------------------------------------------------------------
# Bulk Daily Session Entry
# ---------------------------------------------------------------------------


@api_view(["GET", "POST"])
def bulk_collection_entry(request):
    if request.method == "GET":
        role = request.GET.get("role", "supplier")
        session = request.GET.get("session", "AM")
        date_str = request.GET.get("date", str(timezone.localdate()))
        if role not in ("supplier", "distributor"):
            return JsonResponse({"error": "Invalid role"}, status=400)
        if session not in ("AM", "PM"):
            return JsonResponse({"error": "Invalid session"}, status=400)
        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            return JsonResponse({"error": "Invalid date format"}, status=400)

        model = Supplier if role == "supplier" else Distributor
        existing_by_cid = {
            e.customer_id: e
            for e in model.objects.filter(date=target_date, session=session)
        }

        rows = []
        for customer in Customer.objects.all().order_by("unique_id"):
            entry = existing_by_cid.get(customer.unique_id)
            rows.append(
                {
                    "unique_id": customer.unique_id,
                    "name": customer.name,
                    "phone": customer.phone,
                    "quantity": entry.quantity if entry else "",
                    "fat_percentage": entry.fat_percentage if entry else "",
                    "has_existing": entry is not None,
                }
            )
        return JsonResponse(
            {
                "role": role,
                "date": str(target_date),
                "session": session,
                "rows": rows,
            }
        )

    data = request.data
    role = data.get("role")
    session = data.get("session")
    entries = data.get("entries", [])
    if role not in ("supplier", "distributor"):
        return JsonResponse({"error": "role must be supplier or distributor"}, status=400)
    if session not in ("AM", "PM"):
        return JsonResponse({"error": "session must be AM or PM"}, status=400)
    try:
        target_date = datetime.strptime(str(data.get("date", "")), "%Y-%m-%d").date()
    except ValueError:
        return JsonResponse({"error": "Valid date (YYYY-MM-DD) is required"}, status=400)

    if not isinstance(entries, list):
        return JsonResponse({"error": "entries must be a list"}, status=400)

    model = Supplier if role == "supplier" else Distributor
    customer_map = {c.unique_id: c for c in Customer.objects.all()}

    cleaned = []
    for item in entries:
        uid = str(item.get("unique_id", "")).strip()
        q_raw = item.get("quantity", "")
        f_raw = item.get("fat_percentage", "")
        if q_raw in ("", None) and f_raw in ("", None):
            continue
        if q_raw in ("", None) or f_raw in ("", None):
            return JsonResponse(
                {"error": f"Both quantity and fat % are required for {uid}"},
                status=400,
            )
        customer = customer_map.get(uid)
        if not customer:
            return JsonResponse({"error": f"Customer {uid} not found"}, status=404)
        try:
            qty = float(q_raw)
            fat = float(f_raw)
        except (ValueError, TypeError):
            return JsonResponse(
                {"error": f"Invalid numbers for customer {uid}"}, status=400
            )
        if qty <= 0 or fat <= 0:
            return JsonResponse(
                {"error": f"Quantity and fat % must be > 0 for {uid}"}, status=400
            )
        cleaned.append((customer, qty, fat))

    if not cleaned:
        return JsonResponse(
            {"error": "Enter at least one customer's quantity and fat % to save."},
            status=400,
        )

    created_count = 0
    updated_count = 0
    with transaction.atomic():
        for customer, qty, fat in cleaned:
            _, created = model.objects.update_or_create(
                customer=customer,
                date=target_date,
                session=session,
                defaults={"quantity": qty, "fat_percentage": fat},
            )
            if created:
                created_count += 1
            else:
                updated_count += 1

    return JsonResponse(
        {
            "message": f"Saved {len(cleaned)} {role} entries ({created_count} new, {updated_count} updated).",
            "saved_count": len(cleaned),
            "created_count": created_count,
            "updated_count": updated_count,
        }
    )


# ---------------------------------------------------------------------------
# Advances & Deductions
# ---------------------------------------------------------------------------


@api_view(["GET"])
def advances_list(request):
    qs = AdvanceEntry.objects.select_related("customer").all()
    unique_id = request.GET.get("unique_id", "").strip()
    role = request.GET.get("role", "").strip()
    if unique_id:
        qs = qs.filter(customer__unique_id=unique_id)
    if role in ("supplier", "distributor"):
        qs = qs.filter(role=role)

    items = [
        {
            "id": a.id,
            "unique_id": a.customer.unique_id,
            "customer_name": a.customer.name,
            "role": a.role,
            "date": str(a.date),
            "amount": a.amount,
            "note": a.note,
        }
        for a in qs[:100]
    ]
    total = round(sum(i["amount"] for i in items), 2)
    return JsonResponse({"advances": items, "total_amount": total})


@api_view(["POST"])
def add_advance(request):
    data = request.data
    unique_id = str(data.get("unique_id", "")).strip()
    role = data.get("role", "supplier")
    note = str(data.get("note", "")).strip()

    if role not in ("supplier", "distributor"):
        return JsonResponse({"error": "role must be supplier or distributor"}, status=400)
    try:
        adv_date = datetime.strptime(str(data.get("date", "")), "%Y-%m-%d").date()
        amount = float(data.get("amount"))
    except (ValueError, TypeError):
        return JsonResponse({"error": "Valid date and amount are required"}, status=400)

    if amount <= 0:
        return JsonResponse({"error": "Amount must be greater than zero"}, status=400)

    try:
        customer = Customer.objects.get(unique_id=unique_id)
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)

    adv = AdvanceEntry.objects.create(
        customer=customer,
        role=role,
        date=adv_date,
        amount=round(amount, 2),
        note=note,
    )
    return JsonResponse(
        {
            "message": "Advance / deduction recorded.",
            "advance": {
                "id": adv.id,
                "unique_id": customer.unique_id,
                "customer_name": customer.name,
                "role": adv.role,
                "date": str(adv.date),
                "amount": adv.amount,
                "note": adv.note,
            },
        }
    )


@api_view(["POST"])
def delete_advance(request, advance_id):
    deleted, _ = AdvanceEntry.objects.filter(pk=advance_id).delete()
    if deleted == 0:
        return JsonResponse({"error": "Advance entry not found"}, status=404)
    return JsonResponse({"message": "Advance entry removed."})


@api_view(["GET", "POST"])
def rate_settings(request):
    config = RateConfig.get_active()
    if request.method == "GET":
        return JsonResponse(
            {
                "supplier_rate_per_fat": config.supplier_rate_per_fat,
                "distributor_rate_per_fat": config.distributor_rate_per_fat,
                "currency_symbol": config.currency_symbol,
                "business_name": config.business_name,
                "twilio_configured": _twilio_is_configured(),
            }
        )

    data = request.data
    try:
        sup_rate = float(data.get("supplier_rate_per_fat", config.supplier_rate_per_fat))
        dist_rate = float(data.get("distributor_rate_per_fat", config.distributor_rate_per_fat))
    except (ValueError, TypeError):
        return JsonResponse({"error": "Rates must be valid numbers"}, status=400)

    if sup_rate <= 0 or dist_rate <= 0:
        return JsonResponse({"error": "Rates must be greater than zero"}, status=400)

    config.supplier_rate_per_fat = sup_rate
    config.distributor_rate_per_fat = dist_rate
    config.currency_symbol = str(data.get("currency_symbol", config.currency_symbol)).strip() or "₹"
    config.business_name = (
        str(data.get("business_name", config.business_name)).strip()
        or "Milk Payment Management System"
    )
    config.save()

    return JsonResponse(
        {
            "message": "Settings updated successfully",
            "supplier_rate_per_fat": config.supplier_rate_per_fat,
            "distributor_rate_per_fat": config.distributor_rate_per_fat,
            "currency_symbol": config.currency_symbol,
            "business_name": config.business_name,
        }
    )
