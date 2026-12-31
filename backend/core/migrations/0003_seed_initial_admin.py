from django.contrib.auth.hashers import make_password
from django.db import migrations


def seed_initial_admin_and_rates(apps, schema_editor):
    User = apps.get_model("auth", "User")
    RateConfig = apps.get_model("core", "RateConfig")

    if not User.objects.filter(username="admin").exists():
        User.objects.create(
            username="admin",
            password=make_password("password"),
            is_staff=True,
            is_superuser=True,
            is_active=True,
        )

    RateConfig.objects.get_or_create(pk=1)


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0002_paymentrecord_rateconfig_and_more"),
        ("auth", "__latest__"),
    ]

    operations = [
        migrations.RunPython(seed_initial_admin_and_rates, reverse_code=noop),
    ]
