from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .models import Supplier, Distributor, Customer
from .serializers import SupplierSerializer, DistributorSerializer
from datetime import datetime, timedelta
import json
from io import BytesIO
from xhtml2pdf import pisa
from django.template.loader import render_to_string

# Add Customer
@csrf_exempt
def add_customer(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        unique_id = data['unique_id']

        if Customer.objects.filter(unique_id=unique_id).exists():
            return JsonResponse({'error': f'Customer with unique_id {unique_id} already exists.'}, status=400)

        Customer.objects.create(
            unique_id=unique_id,
            name=data['name'],
            phone=data['phone']
        )
        return JsonResponse({'message': 'Customer added successfully'})

# Remove Customer
@csrf_exempt
def remove_customer(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        customer_id = data.get('unique_id')  # Assuming unique_id is used for identification

        try:
            customer = Customer.objects.get(unique_id=customer_id)
            customer.delete()
            return JsonResponse({'message': 'Customer removed successfully'})
        except Customer.DoesNotExist:
            return JsonResponse({'error': 'Customer not found'}, status=404)

# View Customers
@csrf_exempt
def view_all_customers(request):
    if request.method == 'GET':
        customers = Customer.objects.all().values('unique_id', 'name', 'phone')
        customer_list = list(customers)
        return JsonResponse({'customers': customer_list}, safe=False)
    else:
        return JsonResponse({'error': 'Only GET method is allowed'}, status=405)

# Get Customer by Unique ID
@csrf_exempt
def get_customer_by_unique_id(request, unique_id):
    try:
        customer = Customer.objects.get(unique_id=unique_id)
        return JsonResponse({"customer": customer.name})
    except Customer.DoesNotExist:
        return JsonResponse({"error": "Customer not found"}, status=404)

# Add Supplier
@csrf_exempt
def add_supplier(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)

            # Validate if all required fields are provided
            required_fields = ['unique_id', 'date', 'session', 'fat_percentage', 'quantity']
            for field in required_fields:
                if field not in data:
                    return JsonResponse({'error': f'{field} is required'}, status=400)

            # Try to retrieve the customer by unique_id
            try:
                customer = Customer.objects.get(unique_id=data['unique_id'])
            except Customer.DoesNotExist:
                return JsonResponse({'error': 'Customer not found'}, status=404)

            # Ensure the session is either 'AM' or 'PM'
            if data['session'] not in ['AM', 'PM']:
                return JsonResponse({'error': 'Session must be either AM or PM'}, status=400)

            # Create the supplier object
            supplier = Supplier.objects.create(
                customer=customer,  # Link to customer by unique_id
                date=data['date'],
                session=data['session'],
                fat_percentage=data['fat_percentage'],
                quantity=data['quantity']
            )

            return JsonResponse({'message': 'Supplier added successfully'})

        except json.JSONDecodeError:
            return JsonResponse({'error': 'Invalid JSON format'}, status=400)
        except KeyError as e:
            return JsonResponse({'error': f'Missing field: {str(e)}'}, status=400)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)

    return JsonResponse({'error': 'GET method not allowed'}, status=405)

@csrf_exempt
def add_distributor(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)

            # Validate required fields
            required_fields = ['unique_id', 'date', 'session', 'fat_percentage', 'quantity']
            for field in required_fields:
                if field not in data:
                    return JsonResponse({'error': f'{field} is required'}, status=400)

            # Check if customer exists
            try:
                customer = Customer.objects.get(unique_id=data['unique_id'])
            except Customer.DoesNotExist:
                return JsonResponse({'error': 'Customer not found'}, status=404)

            # Validate session value
            if data['session'] not in ['AM', 'PM']:
                return JsonResponse({'error': 'Session must be either AM or PM'}, status=400)

            # Create Distributor entry
            distributor = Distributor.objects.create(
                customer=customer,
                date=data['date'],
                session=data['session'],
                fat_percentage=data['fat_percentage'],
                quantity=data['quantity']
            )

            return JsonResponse({'message': 'Distributor added successfully'})

        except json.JSONDecodeError:
            return JsonResponse({'error': 'Invalid JSON format'}, status=400)
        except KeyError as e:
            return JsonResponse({'error': f'Missing field: {str(e)}'}, status=400)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)

    return JsonResponse({'error': 'GET method not allowed'}, status=405)

# Generate Supplier Payment
@csrf_exempt
def generate_supplier_payment(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        customer_unique_id = data['unique_id']
        start_date = datetime.strptime(data['start_date'], '%Y-%m-%d').date()
        end_date = datetime.strptime(data['end_date'], '%Y-%m-%d').date()

        try:
            customer = Customer.objects.get(unique_id=customer_unique_id)
            customer_name = customer.name
        except Customer.DoesNotExist:
            return JsonResponse({'error': 'Customer not found'}, status=404)

        result = []
        total_am_amount = 0
        total_pm_amount = 0
        grand_total = 0
        current_date = start_date

        while current_date <= end_date:
            am_supplier_data = Supplier.objects.filter(
                customer=customer, date=current_date, session='AM'
            ).first()
            pm_supplier_data = Supplier.objects.filter(
                customer=customer, date=current_date, session='PM'
            ).first()

            def calc_amount(entry):
                return 8 * entry.quantity * entry.fat_percentage if entry else 0

            am_amount = calc_amount(am_supplier_data)
            pm_amount = calc_amount(pm_supplier_data)

            row = {
                'date': str(current_date),
                'am': {
                    'quantity': am_supplier_data.quantity if am_supplier_data else "-",
                    'fat': am_supplier_data.fat_percentage if am_supplier_data else "-",
                    'amount': am_amount,
                },
                'pm': {
                    'quantity': pm_supplier_data.quantity if pm_supplier_data else "-",
                    'fat': pm_supplier_data.fat_percentage if pm_supplier_data else "-",
                    'amount': pm_amount,
                }
            }

            result.append(row)

            total_am_amount += am_amount
            total_pm_amount += pm_amount

            current_date += timedelta(days=1)

        grand_total = total_am_amount + total_pm_amount

        html = render_to_string('supplier_payment_template.html', {
            'customer_unique_id': customer_unique_id,
            'customer_name': customer_name,
            'start_date': start_date,
            'end_date': end_date,
            'payment_data': result,
            'total_am_amount': total_am_amount,
            'total_pm_amount': total_pm_amount,
            'grand_total': grand_total
        })

        buffer = BytesIO()
        pisa_status = pisa.CreatePDF(html, dest=buffer)

        if pisa_status.err:
            return JsonResponse({'error': 'PDF generation failed'}, status=500)

        buffer.seek(0)
        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="supplier_payment_{customer_unique_id}.pdf"'
        return response

# Generate Distributor Payment
@csrf_exempt
def generate_distributor_payment(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        customer_unique_id = data['unique_id']
        start_date = datetime.strptime(data['start_date'], '%Y-%m-%d').date()
        end_date = datetime.strptime(data['end_date'], '%Y-%m-%d').date()

        try:
            customer = Customer.objects.get(unique_id=customer_unique_id)
            customer_name = customer.name
        except Customer.DoesNotExist:
            return JsonResponse({'error': 'Customer not found'}, status=404)

        result = []
        total_am_amount = 0
        total_pm_amount = 0
        grand_total = 0
        current_date = start_date

        while current_date <= end_date:
            am_distributor_data = Distributor.objects.filter(
                customer=customer, date=current_date, session='AM'
            ).first()
            pm_distributor_data = Distributor.objects.filter(
                customer=customer, date=current_date, session='PM'
            ).first()

            def calc_amount(entry):
                return 9.5 * entry.quantity * entry.fat_percentage if entry else 0

            am_amount = calc_amount(am_distributor_data)
            pm_amount = calc_amount(pm_distributor_data)

            row = {
                'date': str(current_date),
                'am': {
                    'quantity': am_distributor_data.quantity if am_distributor_data else "-",
                    'fat': am_distributor_data.fat_percentage if am_distributor_data else "-",
                    'amount': am_amount,
                },
                'pm': {
                    'quantity': pm_distributor_data.quantity if pm_distributor_data else "-",
                    'fat': pm_distributor_data.fat_percentage if pm_distributor_data else "-",
                    'amount': pm_amount,
                }
            }

            result.append(row)

            total_am_amount += am_amount
            total_pm_amount += pm_amount

            current_date += timedelta(days=1)

        grand_total = total_am_amount + total_pm_amount

        html = render_to_string('distributor_payment_template.html', {
            'customer_unique_id': customer_unique_id,
            'customer_name': customer_name,
            'start_date': start_date,
            'end_date': end_date,
            'payment_data': result,
            'total_am_amount': total_am_amount,
            'total_pm_amount': total_pm_amount,
            'grand_total': grand_total
        })

        buffer = BytesIO()
        pisa_status = pisa.CreatePDF(html, dest=buffer)

        if pisa_status.err:
            return JsonResponse({'error': 'PDF generation failed'}, status=500)

        buffer.seek(0)
        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="distributor_payment_{customer_unique_id}.pdf"'
        return response

# View Details by ID
@csrf_exempt
def view_details_by_id(request):
    if request.method == "POST":
        data = json.loads(request.body)

        customer_unique_id = data.get("unique_id")
        start_date = datetime.strptime(data.get("start_date"), '%Y-%m-%d').date()
        end_date = datetime.strptime(data.get("end_date"), '%Y-%m-%d').date()

        suppliers = Supplier.objects.filter(customer__unique_id=customer_unique_id, date__range=[start_date, end_date])
        distributors = Distributor.objects.filter(customer__unique_id=customer_unique_id, date__range=[start_date, end_date])

        supplier_data = []
        distributor_data = []

        # Collect supplier records grouped by date and session
        current_date = start_date
        while current_date <= end_date:
            am_supplier = suppliers.filter(date=current_date, session='AM').first()
            pm_supplier = suppliers.filter(date=current_date, session='PM').first()

            supplier_data.append({
                "date": current_date,
                "am_quantity": am_supplier.quantity if am_supplier else 0,
                "am_fat": am_supplier.fat_percentage if am_supplier else 0,
                "pm_quantity": pm_supplier.quantity if pm_supplier else 0,
                "pm_fat": pm_supplier.fat_percentage if pm_supplier else 0,
            })
            current_date += timedelta(days=1)

        # Collect distributor records grouped by date and session
        current_date = start_date
        while current_date <= end_date:
            am_distributor = distributors.filter(date=current_date, session='AM').first()
            pm_distributor = distributors.filter(date=current_date, session='PM').first()

            distributor_data.append({
                "date": current_date,
                "am_quantity": am_distributor.quantity if am_distributor else 0,
                "am_fat": am_distributor.fat_percentage if am_distributor else 0,
                "pm_quantity": pm_distributor.quantity if pm_distributor else 0,
                "pm_fat": pm_distributor.fat_percentage if pm_distributor else 0,
            })
            current_date += timedelta(days=1)

        html = render_to_string('view_details_by_id_template.html', {
            'customer_unique_id': customer_unique_id,
            'start_date': start_date,
            'end_date': end_date,
            'supplier_data': supplier_data,
            'distributor_data': distributor_data
        })

        return JsonResponse({"html": html})

# View Details by Session
@csrf_exempt
def view_details_by_session(request):
    if request.method == "POST":
        data = json.loads(request.body)

        date = datetime.strptime(data.get("date"), '%Y-%m-%d').date()
        session = data.get("session")

        suppliers = Supplier.objects.filter(date=date, session=session)
        distributors = Distributor.objects.filter(date=date, session=session)

        supplier_records = []
        distributor_records = []

        for entry in suppliers:
            supplier_records.append({
                "unique_id": entry.customer.unique_id,
                "quantity": entry.quantity,
                "fat": entry.fat_percentage,
            })

        for entry in distributors:
            distributor_records.append({
                "unique_id": entry.customer.unique_id,
                "quantity": entry.quantity,
                "fat": entry.fat_percentage,
            })

        html = render_to_string('view_details_by_session_template.html', {
            'date': date,
            'session': session,
            'supplier_records': supplier_records,
            'distributor_records': distributor_records
        })

        return JsonResponse({"html": html})

# Remove Supplier
@csrf_exempt
def remove_supplier_details(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        customer_unique_id = data.get('unique_id')
        date = datetime.strptime(data['date'], '%Y-%m-%d').date()  # Convert date string to date object
        session = data.get('session')  # AM/PM

        try:
            # Locate the customer by unique ID
            customer = Customer.objects.get(unique_id=customer_unique_id)

            # Remove all supplier records for the given customer, date, and session
            deleted_count, _ = Supplier.objects.filter(customer=customer, date=date, session=session).delete()

            if deleted_count == 0:
                return JsonResponse({'error': 'No supplier records found for given details'}, status=404)

            return JsonResponse({'message': f'{deleted_count} supplier record(s) removed successfully'})

        except Customer.DoesNotExist:
            return JsonResponse({'error': 'Customer not found'}, status=404)

# Remove Distributor
@csrf_exempt
def remove_distributor_details(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        customer_unique_id = data.get('unique_id')
        date = datetime.strptime(data['date'], '%Y-%m-%d').date()  # Convert date string to date object
        session = data.get('session')  # AM/PM

        try:
            # Locate the customer by unique ID
            customer = Customer.objects.get(unique_id=customer_unique_id)

            # Remove all distributor records for the given customer, date, and session
            deleted_count, _ = Distributor.objects.filter(customer=customer, date=date, session=session).delete()

            if deleted_count == 0:
                return JsonResponse({'error': 'No distributor records found for given details'}, status=404)

            return JsonResponse({'message': f'{deleted_count} distributor record(s) removed successfully'})

        except Customer.DoesNotExist:
            return JsonResponse({'error': 'Customer not found'}, status=404)
