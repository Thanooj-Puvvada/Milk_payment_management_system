import os
from django.contrib import admin
from django.urls import path, include
from django.shortcuts import redirect
from core import views

def redirect_to_frontend(request):
    return redirect(os.environ.get("FRONTEND_URL", "http://localhost:3000/"))

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('core.urls')),
    path('', redirect_to_frontend),
]
