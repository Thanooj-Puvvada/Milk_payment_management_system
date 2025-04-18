from django.urls import path
from . import views

urlpatterns = [
    path('add-customer/', views.add_customer),
    path('view-customers/', views.view_all_customers, name='view_all_customers'),
    path('remove-customer/', views.remove_customer),
    path('add-supplier/', views.add_supplier),
    path('generate-supplier-payment/', views.generate_supplier_payment),
    path('remove-supplier-details/', views.remove_supplier_details),
    path('add-distributor/', views.add_distributor),
    path('generate-distributor-payment/', views.generate_distributor_payment),
    path('remove-distributor-details/', views.remove_distributor_details),
    path('customers/<str:unique_id>/', views.get_customer_by_unique_id, name='get_customer_by_unique_id'),
    path('view-details-by-id/', views.view_details_by_id),
    path('view-details-by-session/', views.view_details_by_session),
]
