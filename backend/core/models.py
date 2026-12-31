from django.db import models


class Customer(models.Model):
    id = models.AutoField(primary_key=True)
    unique_id = models.CharField(max_length=20, unique=True, null=False)
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=15)

    def __str__(self):
        return f"{self.name} (ID: {self.unique_id})"


class Supplier(models.Model):
    entry_id = models.AutoField(primary_key=True)
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="suppliers",
        to_field="unique_id",
    )
    date = models.DateField()
    session = models.CharField(max_length=2, choices=[("AM", "AM"), ("PM", "PM")])
    quantity = models.FloatField()
    fat_percentage = models.FloatField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["customer", "date", "session"],
                name="unique_supplier_session",
            )
        ]

    def __str__(self):
        return f"Supplier {self.customer.unique_id} - {self.date} ({self.session})"


class Distributor(models.Model):
    entry_id = models.AutoField(primary_key=True)
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="distributors",
        to_field="unique_id",
    )
    date = models.DateField()
    session = models.CharField(max_length=2, choices=[("AM", "AM"), ("PM", "PM")])
    quantity = models.FloatField()
    fat_percentage = models.FloatField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["customer", "date", "session"],
                name="unique_distributor_session",
            )
        ]

    def __str__(self):
        return f"Distributor {self.customer.unique_id} - {self.date} ({self.session})"


class RateConfig(models.Model):
    """Singleton-style dairy billing rate and business configuration."""

    supplier_rate_per_fat = models.FloatField(default=8.0)
    distributor_rate_per_fat = models.FloatField(default=9.5)
    currency_symbol = models.CharField(max_length=8, default="₹")
    business_name = models.CharField(
        max_length=120, default="Milk Payment Management System"
    )
    updated_at = models.DateTimeField(auto_now=True)

    @classmethod
    def get_active(cls):
        config, _ = cls.objects.get_or_create(pk=1)
        return config

    def __str__(self):
        return (
            f"Rates (Supplier: {self.supplier_rate_per_fat}, "
            f"Distributor: {self.distributor_rate_per_fat})"
        )


class PaymentRecord(models.Model):
    """Tracks generated billing statements, payment settlement, and message delivery."""

    ROLE_CHOICES = [("supplier", "Supplier"), ("distributor", "Distributor")]
    STATUS_CHOICES = [("pending", "Pending"), ("paid", "Paid")]

    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="payments",
        to_field="unique_id",
    )
    role = models.CharField(max_length=16, choices=ROLE_CHOICES)
    start_date = models.DateField()
    end_date = models.DateField()
    rate_per_fat = models.FloatField()
    total_am_amount = models.FloatField(default=0)
    total_pm_amount = models.FloatField(default=0)
    grand_total = models.FloatField(default=0)
    advance_deducted = models.FloatField(default=0)
    net_total = models.FloatField(default=0)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="pending")
    message_delivered = models.BooleanField(default=False)
    delivery_channel = models.CharField(max_length=32, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return (
            f"{self.role.title()} Payment {self.customer.unique_id} "
            f"({self.start_date} to {self.end_date}) - {self.status}"
        )


class AdvanceEntry(models.Model):
    """Tracks cash advances or feed/item deductions applied against bills."""

    ROLE_CHOICES = [("supplier", "Supplier"), ("distributor", "Distributor")]

    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="advances",
        to_field="unique_id",
    )
    role = models.CharField(max_length=16, choices=ROLE_CHOICES, default="supplier")
    date = models.DateField()
    amount = models.FloatField()
    note = models.CharField(max_length=200, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "-created_at"]

    def __str__(self):
        return f"Advance {self.customer.unique_id} ({self.role}) - {self.amount} on {self.date}"
