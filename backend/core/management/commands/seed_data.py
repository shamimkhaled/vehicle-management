from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from decimal import Decimal
import random
from core.models import (
    UserRole, Profile, Mechanic, Vehicle, ServiceRecord, ServiceItem,
    ServiceCategory, ServiceStatus, PaymentStatus
)

FIRST_NAMES = ["Md.", "Mohammad", "Arif", "Tanvir", "Kamrul", "Nayeem", "Mahmudul", "Sultana", "Hasan", "Rashed", "Zubair", "Faisal", "Shahid", "Anisur", "Farhan", "Nasir", "Tariq", "Imran", "Monir", "Ashik"]
LAST_NAMES = ["Hossain", "Ahmed", "Chowdhury", "Karim", "Rahman", "Islam", "Hasan", "Ali", "Miah", "Siddique", "Khan", "Talukder", "Sarkar", "Uddin", "Bhuiyan", "Barua", "Akhtar", "Begum", "Dewan", "Kazi"]
METRO_ZONES = ["DHAKA METRO", "CHATTO METRO", "SYLHET METRO", "RAJ METRO", "KHULNA METRO", "COMILLA", "BARISHAL METRO"]
SERIES_CODES = ["GA", "GHA", "KHA", "CHA", "BHA", "HA", "LA", "MA", "NA", "TA", "DA"]
CAR_MODELS = [
    "Toyota Allion 2017", "Toyota Corolla Axio 2018", "Toyota Premio 2019", "Toyota Fielder 2016",
    "Honda Vezel Hybrid 2018", "Honda Grace 2017", "Nissan X-Trail 2019", "Mitsubishi Pajero Sport 2016",
    "Hyundai Tucson 2020", "Toyota Noah 2015", "Toyota HiAce Super GL", "Suzuki Swift 2019"
]
PAYMENT_METHODS = ["Cash", "bKash", "Nagad", "Card", "Bank"]

SERVICE_TEMPLATES = [
    (ServiceCategory.ENGINE, ["Synthetic 5W-30 Oil & OEM Filter", "Spark Plug Replacement (4x)", "Timing Chain Inspection", "Engine Coolant Flush & Top-up"], (2500, 6000), (500, 1500)),
    (ServiceCategory.WHEEL, ["4-Wheel Laser Alignment & Nitrogen", "Brake Pad Replacement Front", "Tyre Rotation & High Speed Balancing", "Wheel Bearing Replacement"], (800, 4500), (400, 1200)),
    (ServiceCategory.GLASS, ["Front Windshield Crack Repair", "OEM Wiper Blades Set (Pair)", "Power Window Motor Service", "Rear Defogger Line Repair"], (600, 3500), (300, 1000)),
    (ServiceCategory.COLOR, ["Left Door Dent Pulling & 2K Paint", "Front Bumper Respray & Polish", "Full Body Ceramic Coating 9H", "Scratch Removal & Buffing"], (1500, 12000), (1000, 5000)),
    (ServiceCategory.CNG_LPG, ["CNG Cylinder Safety Valve Testing", "LPG Reducer Diaphragm Overhaul", "Gas Leakage Sensor Calibration", "Sequential Injector Cleaning"], (1200, 5500), (600, 1800)),
    (ServiceCategory.FUEL, ["Fuel Pump Assembly Replacement", "High Pressure Injector Ultrasonication", "Fuel Tank Sediment Flushing", "Fuel Filter Replacement"], (1000, 4800), (500, 1500)),
    (ServiceCategory.CHASSIS, ["Front Suspension Bush Set Replacement", "Rear Shock Absorber Pair", "Steering Rack Boot & Tie Rod End", "Lower Arm Ball Joint Set"], (2000, 8500), (800, 2500)),
]


class Command(BaseCommand):
    help = 'Seeds users, mechanics, vehicles, and supports high-volume scale data generation'

    def add_arguments(self, parser):
        parser.add_argument('--bulk', type=int, default=0, help='Number of additional bulk vehicles & service records to generate for 50K scale')

    def handle(self, *args, **options):
        bulk_count = options.get('bulk') or 0
        self.stdout.write("Seeding baseline users, mechanics, and workshop master data...")

        # 1. Baseline Users
        users_meta = [
            ('admin', 'admin123', 'admin@garage.bd', UserRole.ADMIN, '01711000001', 'Arif', 'Hossain (Owner)'),
            ('manager', 'manager123', 'manager@garage.bd', UserRole.MANAGER, '01811000002', 'Tanvir', 'Ahmed (Manager)'),
            ('mechanic', 'mechanic123', 'mechanic@garage.bd', UserRole.MECHANIC, '01911000003', 'Md.', 'Rafiq (Lead Mechanic)'),
        ]

        created_users = {}
        for username, password, email, role, phone, first, last in users_meta:
            u, created = User.objects.get_or_create(username=username, defaults={'email': email, 'first_name': first, 'last_name': last})
            if created or not u.has_usable_password():
                u.set_password(password)
                u.is_staff = (role == UserRole.ADMIN)
                u.is_superuser = (role == UserRole.ADMIN)
                u.save()
            profile, _ = Profile.objects.get_or_create(user=u, defaults={'role': role, 'phone': phone})
            profile.role = role
            profile.phone = phone
            profile.save()
            created_users[username] = u

        # 2. Baseline Mechanics
        mechanics_data = [
            ('Md. Rafiqul Islam', '01711223344', 'Engine Expert & Overhaul', created_users['mechanic']),
            ('Kabir Hossain', '01822334455', 'Wheel, Alignment & Suspension', None),
            ('Sajid Mahmud', '01933445566', 'CNG / LPG Gas Specialist', None),
            ('Belal Ahmed', '01644556677', 'Denting, Paint & Body Shop', None),
            ('Zahir Uddin', '01555667788', 'Fuel System & Electrical', None),
        ]

        mechanic_objs = []
        for name, phone, spec, u_linked in mechanics_data:
            m, _ = Mechanic.objects.get_or_create(name=name, defaults={'phone': phone, 'specialty': spec, 'user': u_linked})
            mechanic_objs.append(m)

        # 3. Baseline Demo Vehicles
        vehicles_data = [
            ('DHAKA METRO-GA-15-1234', 'Kamrul Hasan', '01712345678', 'Toyota Allion 2017', 'Regular customer, uses Synthetic 5W-30'),
            ('DHAKA METRO-GHA-11-5678', 'Nayeem Chowdhury', '01898765432', 'Toyota Corolla Axio 2016', 'CNG Conversion done in 2021'),
            ('CHATTO METRO-KA-21-9012', 'Mahmudul Karim', '01955667788', 'Honda Vezel Hybrid 2018', 'Dual-clutch transmission service check'),
            ('DHAKA METRO-KHA-22-3344', 'Sultana Begum', '01677889900', 'Mitsubishi Pajero Sport 2015', 'Suspension and 4WD drive inspection'),
            ('DHAKA METRO-CHA-53-7788', 'Hasan Al Mamun', '01722334455', 'Nissan X-Trail 2019', 'Fleet vehicle, Monthly inspection'),
        ]

        veh_objs = []
        for plate, owner, phone, model, note in vehicles_data:
            v, _ = Vehicle.objects.get_or_create(car_number=plate, defaults={
                'owner_name': owner,
                'owner_phone': phone,
                'vehicle_model': model,
                'notes': note
            })
            veh_objs.append(v)

        today = timezone.localdate()
        manager_user = created_users['manager']

        # 4. Generate High Volume Bulk Data if requested
        if bulk_count > 0:
            self.stdout.write(f"Generating {bulk_count} bulk vehicles and service records for high-scale pagination testing...")
            existing_count = Vehicle.objects.count()
            
            new_vehicles = []
            for i in range(1, bulk_count + 1):
                idx = existing_count + i
                metro = random.choice(METRO_ZONES)
                series = random.choice(SERIES_CODES)
                class_num = random.choice(["11", "12", "13", "14", "15", "21", "22", "33", "53"])
                seq_num = f"{idx % 9999 + 1:04d}"
                plate = f"{metro}-{series}-{class_num}-{seq_num}"
                
                owner = f"{random.choice(FIRST_NAMES)} {random.choice(LAST_NAMES)}"
                phone = f"01{random.choice(['7', '8', '9', '6', '3'])}{random.randint(10000000, 99999999)}"
                model = random.choice(CAR_MODELS)
                
                new_vehicles.append(Vehicle(
                    car_number=plate,
                    owner_name=owner,
                    owner_phone=phone,
                    vehicle_model=model,
                    notes="High-volume scale indexed record"
                ))

            # Bulk create vehicles in chunks of 2000
            created_v_objs = Vehicle.objects.bulk_create(new_vehicles, batch_size=2000, ignore_conflicts=True)
            self.stdout.write(f"  ✓ {len(created_v_objs)} vehicles successfully indexed in database.")

            # Create bulk service records
            recent_vehicles = Vehicle.objects.all().order_by('-id')[:bulk_count]
            records_to_create = []
            
            for i, veh in enumerate(recent_vehicles):
                days_ago = random.randint(0, 180)
                s_date = today - timedelta(days=days_ago)
                st = random.choice([ServiceStatus.DELIVERED, ServiceStatus.READY, ServiceStatus.IN_PROGRESS, ServiceStatus.RECEIVED])
                pm = random.choice(PAYMENT_METHODS)
                
                jc_no = f"JC-{s_date.strftime('%Y%m%d')}-{i+1:05d}"
                records_to_create.append(ServiceRecord(
                    vehicle=veh,
                    job_card_no=jc_no,
                    service_date=s_date,
                    status=st,
                    payment_method=pm,
                    created_by=manager_user,
                    notes=f"Periodic maintenance service"
                ))

            created_records = ServiceRecord.objects.bulk_create(records_to_create, batch_size=2000, ignore_conflicts=True)
            self.stdout.write(f"  ✓ {len(created_records)} job cards created.")

            # Create line items
            all_records = ServiceRecord.objects.filter(items__isnull=True)[:len(created_records)]
            items_to_create = []
            
            for rec in all_records:
                chosen_templates = random.sample(SERVICE_TEMPLATES, k=random.randint(1, 3))
                rec_parts = Decimal('0.00')
                rec_labor = Decimal('0.00')
                
                for cat, descriptions, (min_p, max_p), (min_l, max_l) in chosen_templates:
                    p_cost = Decimal(str(random.randint(min_p // 100, max_p // 100) * 100))
                    l_cost = Decimal(str(random.randint(min_l // 100, max_l // 100) * 100))
                    rec_parts += p_cost
                    rec_labor += l_cost
                    
                    items_to_create.append(ServiceItem(
                        record=rec,
                        category=cat,
                        work_description=random.choice(descriptions),
                        mechanic=random.choice(mechanic_objs),
                        parts_cost=p_cost,
                        service_charge=l_cost,
                        is_completed=(rec.status in [ServiceStatus.READY, ServiceStatus.DELIVERED])
                    ))
                
                # compute total
                rec.total_parts_cost = rec_parts
                rec.total_service_charge = rec_labor
                rec.discount = Decimal(str(random.choice([0, 200, 500, 1000])))
                rec.grand_total = max(Decimal('0.00'), (rec_parts + rec_labor) - rec.discount)
                
                if rec.status == ServiceStatus.DELIVERED:
                    rec.paid_amount = rec.grand_total
                    rec.due_amount = Decimal('0.00')
                    rec.payment_status = PaymentStatus.PAID
                elif rec.status == ServiceStatus.IN_PROGRESS:
                    rec.paid_amount = Decimal(str(random.choice([0, 1000, 2000])))
                    rec.due_amount = max(Decimal('0.00'), rec.grand_total - rec.paid_amount)
                    rec.payment_status = PaymentStatus.PARTIAL if rec.paid_amount > 0 else PaymentStatus.DUE
                else:
                    rec.paid_amount = Decimal('0.00')
                    rec.due_amount = rec.grand_total
                    rec.payment_status = PaymentStatus.DUE

            ServiceItem.objects.bulk_create(items_to_create, batch_size=3000)
            ServiceRecord.objects.bulk_update(
                all_records,
                ['total_parts_cost', 'total_service_charge', 'discount', 'grand_total', 'paid_amount', 'due_amount', 'payment_status'],
                batch_size=2000
            )
            self.stdout.write(self.style.SUCCESS(f"Generated {len(items_to_create)} itemized category tasks!"))

        self.stdout.write(self.style.SUCCESS("Database seeding completed successfully!"))
