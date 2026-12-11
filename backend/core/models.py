from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
import re


class UserRole(models.TextChoices):
    ADMIN = 'ADMIN', 'Super Admin / Owner'
    MANAGER = 'MANAGER', 'Manager / Receptionist'
    MECHANIC = 'MECHANIC', 'Mechanic / Technician'


class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=20, choices=UserRole.choices, default=UserRole.MANAGER)
    phone = models.CharField(max_length=20, blank=True, default='')

    def __str__(self):
        return f"{self.user.username} ({self.get_role_display()})"


class Mechanic(models.Model):
    user = models.OneToOneField(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='mechanic_profile')
    name = models.CharField(max_length=120)
    phone = models.CharField(max_length=30)
    specialty = models.CharField(max_length=150, help_text="e.g. Engine Expert, CNG Specialist, Wheel Alignment")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.specialty}"

    class Meta:
        ordering = ['name']


class Vehicle(models.Model):
    # car_number format: e.g. "Dhaka Metro-Ga-15-1234" or "Chatto Metro-Gha-11-5678"
    car_number = models.CharField(max_length=50, unique=True, db_index=True)
    owner_name = models.CharField(max_length=120)
    owner_phone = models.CharField(max_length=30, db_index=True)
    vehicle_model = models.CharField(max_length=120, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        # Normalize car number: trim whitespace and upper-case
        if self.car_number:
            self.car_number = self.car_number.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.car_number} ({self.owner_name})"

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['car_number']),
            models.Index(fields=['owner_phone']),
            models.Index(fields=['owner_name']),
        ]


class ServiceCategory(models.TextChoices):
    WHEEL = 'Wheel', 'Wheel (চাকা, টায়ার ও হুইল অ ালাইনেমেন্ট)'
    GLASS = 'Glass', 'Glass (গ্লাস ও উইন্ডশিল্ড)'
    ENGINE = 'Engine', 'Engine (ইঞ্জিন সার্ভিসিং ও মেরামত)'
    COLOR = 'Color', 'Color (রং ও ডেন্টিং-পেইন্টিং)'
    CNG_LPG = 'CNG / LPG', 'CNG / LPG (গ্যাস সিস্টেম ও সিলিন্ডার)'
    FUEL = 'Fuel', 'Fuel (ফুয়েল পাম্প ও লাইন)'
    CHASSIS = 'Chassis', 'Chassis (চ্যাসিস ও সাসপেনশন)'


class ServiceStatus(models.TextChoices):
    RECEIVED = 'Received', 'Received (গাড়ি গৃহীত)'
    IN_PROGRESS = 'In Progress', 'In Progress (চলমান কাজ)'
    READY = 'Ready', 'Ready (কাজ সম্পন্ন)'
    DELIVERED = 'Delivered', 'Delivered (ডেলিভারি সম্পন্ন)'
    CANCELLED = 'Cancelled', 'Cancelled'


class PaymentStatus(models.TextChoices):
    PAID = 'Paid', 'Paid (পরিশোধিত)'
    PARTIAL = 'Partial', 'Partial (আংশিক পরিশোধিত)'
    DUE = 'Due', 'Due (বকেয়া)'


from decimal import Decimal

class ServiceRecord(models.Model):
    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE, related_name='service_records')
    job_card_no = models.CharField(max_length=40, unique=True, blank=True)
    service_date = models.DateField(default=timezone.localdate)
    status = models.CharField(max_length=30, choices=ServiceStatus.choices, default=ServiceStatus.RECEIVED)
    
    total_parts_cost = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    total_service_charge = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    grand_total = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    paid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    due_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    
    payment_status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.DUE)
    payment_method = models.CharField(max_length=50, blank=True, default='Cash')
    
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def calculate_totals(self):
        items = self.items.all()
        parts = sum((Decimal(str(item.parts_cost)) for item in items), Decimal('0.00'))
        service = sum((Decimal(str(item.service_charge)) for item in items), Decimal('0.00'))
        disc = Decimal(str(self.discount or '0.00'))
        paid = Decimal(str(self.paid_amount or '0.00'))
        
        self.total_parts_cost = parts
        self.total_service_charge = service
        self.grand_total = max(Decimal('0.00'), (parts + service) - disc)
        self.due_amount = max(Decimal('0.00'), self.grand_total - paid)
        
        if self.paid_amount >= self.grand_total and self.grand_total > Decimal('0.00'):
            self.payment_status = PaymentStatus.PAID
        elif self.paid_amount > Decimal('0.00'):
            self.payment_status = PaymentStatus.PARTIAL
        else:
            self.payment_status = PaymentStatus.DUE

    def save(self, *args, **kwargs):
        if not self.job_card_no:
            date_str = timezone.now().strftime('%Y%m%d')
            count = ServiceRecord.objects.filter(created_at__date=timezone.now().date()).count() + 1
            self.job_card_no = f"JC-{date_str}-{count:03d}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.job_card_no} - {self.vehicle.car_number} ({self.status})"

    class Meta:
        ordering = ['-service_date', '-created_at']
        indexes = [
            models.Index(fields=['job_card_no']),
            models.Index(fields=['service_date', 'status']),
            models.Index(fields=['payment_status']),
            models.Index(fields=['vehicle', '-service_date']),
            models.Index(fields=['created_at']),
        ]


class ServiceItem(models.Model):
    record = models.ForeignKey(ServiceRecord, on_delete=models.CASCADE, related_name='items')
    category = models.CharField(max_length=30, choices=ServiceCategory.choices)
    work_description = models.CharField(max_length=255)
    mechanic = models.ForeignKey(Mechanic, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_items')
    parts_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    service_charge = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def item_total(self):
        return self.parts_cost + self.service_charge

    class Meta:
        indexes = [
            models.Index(fields=['category']),
            models.Index(fields=['mechanic', 'is_completed']),
        ]

    def __str__(self):
        return f"{self.category}: {self.work_description}"
