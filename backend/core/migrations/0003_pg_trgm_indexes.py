from django.db import migrations


def create_trgm_indexes(apps, schema_editor):
    if schema_editor.connection.vendor != 'postgresql':
        return
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS vehicle_car_number_trgm_idx "
            "ON core_vehicle USING gin (car_number gin_trgm_ops)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS vehicle_owner_phone_trgm_idx "
            "ON core_vehicle USING gin (owner_phone gin_trgm_ops)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS vehicle_owner_name_trgm_idx "
            "ON core_vehicle USING gin (owner_name gin_trgm_ops)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS servicerecord_job_card_trgm_idx "
            "ON core_servicerecord USING gin (job_card_no gin_trgm_ops)"
        )


def drop_trgm_indexes(apps, schema_editor):
    if schema_editor.connection.vendor != 'postgresql':
        return
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("DROP INDEX IF EXISTS vehicle_car_number_trgm_idx")
        cursor.execute("DROP INDEX IF EXISTS vehicle_owner_phone_trgm_idx")
        cursor.execute("DROP INDEX IF EXISTS vehicle_owner_name_trgm_idx")
        cursor.execute("DROP INDEX IF EXISTS servicerecord_job_card_trgm_idx")


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0002_alter_servicerecord_service_date_and_more'),
    ]

    operations = [
        migrations.RunPython(create_trgm_indexes, drop_trgm_indexes),
    ]
