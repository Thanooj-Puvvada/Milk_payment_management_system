from django.contrib import admin
from .models import Customer, Supplier, Distributor, RateConfig, PaymentRecord, AdvanceEntry

admin.site.register(Customer)
admin.site.register(Supplier)
admin.site.register(Distributor)
admin.site.register(RateConfig)
admin.site.register(PaymentRecord)
admin.site.register(AdvanceEntry)
