from django.db import models

# Customer Model
class Customer(models.Model):
    id = models.AutoField(primary_key=True)
    unique_id = models.CharField(max_length=20, unique=True, null=False)
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=15)

    def __str__(self):
        return f"{self.name} (ID: {self.unique_id})"

# Supplier Model
class Supplier(models.Model):
    entry_id = models.AutoField(primary_key=True)
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="suppliers", to_field="unique_id")
    date = models.DateField()
    session = models.CharField(max_length=2, choices=[('AM', 'AM'), ('PM', 'PM')])
    quantity = models.FloatField()
    fat_percentage = models.FloatField()

    def __str__(self):
        return f"Supplier {self.customer.unique_id} - {self.date} ({self.session})"

# Distributor Model
class Distributor(models.Model):
    entry_id = models.AutoField(primary_key=True)
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="distributors", to_field="unique_id")
    date = models.DateField()
    session = models.CharField(max_length=2, choices=[('AM', 'AM'), ('PM', 'PM')])
    quantity = models.FloatField()
    fat_percentage = models.FloatField()

    def __str__(self):
        return f"Distributor {self.customer.unique_id} - {self.date} ({self.session})"
