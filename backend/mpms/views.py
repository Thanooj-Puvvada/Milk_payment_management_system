from django.http import JsonResponse
from core.models import Customer, Supplier, Distributor
from django.views.decorators.csrf import csrf_exempt
from datetime import datetime

@csrf_exempt
def get_customer_by_id(request, id):
    try:
        customer = Customer.objects.get(id=id)
        return JsonResponse({'name': customer.name})
    except Customer.DoesNotExist:
        return JsonResponse({'error': 'Customer not found'}, status=404)

