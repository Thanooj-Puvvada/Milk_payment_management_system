from django.urls import path
from . import views

urlpatterns = [
    # Authentication
    path("auth/login/", views.auth_login, name="auth_login"),
    path("auth/logout/", views.auth_logout, name="auth_logout"),
    path("auth/me/", views.auth_me, name="auth_me"),
    path("auth/change-password/", views.auth_change_password, name="auth_change_password"),

    # Customers
    path("add-customer/", views.add_customer),
    path("update-customer/", views.update_customer),
    path("view-customers/", views.view_all_customers, name="view_all_customers"),
    path("remove-customer/", views.remove_customer),
    path("customers/<str:unique_id>/", views.get_customer_by_unique_id, name="get_customer_by_unique_id"),

    # Supplier & Distributor Entries
    path("add-supplier/", views.add_supplier),
    path("remove-supplier-details/", views.remove_supplier_details),
    path("add-distributor/", views.add_distributor),
    path("remove-distributor-details/", views.remove_distributor_details),
    path("bulk-collection-entry/", views.bulk_collection_entry),

    # Advances & Deductions
    path("advances/", views.advances_list),
    path("advances/add/", views.add_advance),
    path("advances/<int:advance_id>/delete/", views.delete_advance),

    # Reports, CSV & Dashboard
    path("view-details-by-id/", views.view_details_by_id),
    path("view-details-by-session/", views.view_details_by_session),
    path("export-records-csv/", views.export_records_csv),
    path("dashboard-summary/", views.dashboard_summary),

    # Settings
    path("settings/rates/", views.rate_settings),

    # Payments & Messaging
    path("preview-payment/", views.preview_payment),
    path("generate-supplier-payment/", views.generate_supplier_payment),
    path("generate-distributor-payment/", views.generate_distributor_payment),
    path("payments/", views.payment_records_list),
    path("payments/record/", views.save_payment_record),
    path("payments/<int:payment_id>/mark-paid/", views.mark_payment_paid),
    path("payments/<int:payment_id>/send-message/", views.deliver_payment_message),
]
