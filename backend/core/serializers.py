from rest_framework import serializers
from .models import Supplier, Distributor, Customer

class SupplierSerializer(serializers.ModelSerializer):
    unique_id = serializers.CharField(source='customer.unique_id')

    class Meta:
        model = Supplier
        fields = ['unique_id', 'date', 'session', 'fat_percentage', 'quantity']

    def create(self, validated_data):
        customer_unique_id = validated_data.pop('customer')['unique_id']
        customer = Customer.objects.get(unique_id=customer_unique_id)
        return Supplier.objects.create(customer=customer, **validated_data)

class DistributorSerializer(serializers.ModelSerializer):
    unique_id = serializers.CharField(source='customer.unique_id')

    class Meta:
        model = Distributor
        fields = ['unique_id', 'date', 'session', 'fat_percentage', 'quantity']

    def create(self, validated_data):
        customer_unique_id = validated_data.pop('customer')['unique_id']
        customer = Customer.objects.get(unique_id=customer_unique_id)
        return Distributor.objects.create(customer=customer, **validated_data)

class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = ['unique_id', 'name', 'phone']
