from rest_framework import serializers
from django.contrib.auth.models import User
from .models import UserRole, Profile, Mechanic, Vehicle, ServiceRecord, ServiceItem, ServiceCategory, ServiceStatus, PaymentStatus
from django.db import transaction


class ProfileSerializer(serializers.ModelSerializer):
    role_display = serializers.CharField(source='get_role_display', read_only=True)

    class Meta:
        model = Profile
        fields = ['role', 'role_display', 'phone']


class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    role_display = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()
    mechanic_id = serializers.SerializerMethodField()
    specialty = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'is_active', 'role', 'role_display', 'phone', 'mechanic_id', 'specialty'
        ]

    def get_role(self, obj):
        if hasattr(obj, 'profile'):
            return obj.profile.role
        return UserRole.ADMIN if obj.is_superuser else UserRole.MANAGER

    def get_role_display(self, obj):
        if hasattr(obj, 'profile'):
            return obj.profile.get_role_display()
        return 'Super Admin / Owner' if obj.is_superuser else 'Manager / Receptionist'

    def get_phone(self, obj):
        return obj.profile.phone if hasattr(obj, 'profile') else ''

    def get_mechanic_id(self, obj):
        return obj.mechanic_profile.id if hasattr(obj, 'mechanic_profile') and obj.mechanic_profile else None

    def get_specialty(self, obj):
        return obj.mechanic_profile.specialty if hasattr(obj, 'mechanic_profile') and obj.mechanic_profile else ''


class StaffUserManageSerializer(serializers.ModelSerializer):
    role = serializers.ChoiceField(choices=UserRole.choices, default=UserRole.MANAGER)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')
    specialty = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    role_display = serializers.SerializerMethodField(read_only=True)
    mechanic_id = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'is_active',
            'password', 'role', 'role_display', 'phone', 'specialty', 'mechanic_id', 'date_joined'
        ]
        read_only_fields = ['id', 'date_joined', 'role_display', 'mechanic_id']

    def get_role_display(self, obj):
        if hasattr(obj, 'profile'):
            return obj.profile.get_role_display()
        return 'Super Admin / Owner' if obj.is_superuser else 'Manager / Receptionist'

    def get_mechanic_id(self, obj):
        return obj.mechanic_profile.id if hasattr(obj, 'mechanic_profile') and obj.mechanic_profile else None

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        rep['role'] = instance.profile.role if hasattr(instance, 'profile') else (UserRole.ADMIN if instance.is_superuser else UserRole.MANAGER)
        rep['phone'] = instance.profile.phone if hasattr(instance, 'profile') else ''
        rep['specialty'] = instance.mechanic_profile.specialty if hasattr(instance, 'mechanic_profile') and instance.mechanic_profile else ''
        return rep

    def create(self, validated_data):
        role = validated_data.pop('role', UserRole.MANAGER)
        phone = validated_data.pop('phone', '')
        specialty = validated_data.pop('specialty', '')
        password = validated_data.pop('password', '')
        if not password:
            raise serializers.ValidationError({'password': 'Password is required when creating a new user.'})

        with transaction.atomic():
            user = User.objects.create(
                username=validated_data['username'].strip(),
                email=validated_data.get('email', '').strip(),
                first_name=validated_data.get('first_name', '').strip(),
                last_name=validated_data.get('last_name', '').strip(),
                is_active=validated_data.get('is_active', True),
                is_staff=(role == UserRole.ADMIN),
                is_superuser=(role == UserRole.ADMIN),
            )
            user.set_password(password)
            user.save()

            Profile.objects.update_or_create(
                user=user,
                defaults={'role': role, 'phone': phone}
            )

            if role == UserRole.MECHANIC:
                full_name = f"{user.first_name} {user.last_name}".strip() or user.username
                Mechanic.objects.update_or_create(
                    user=user,
                    defaults={
                        'name': full_name,
                        'phone': phone or '01700000000',
                        'specialty': specialty.strip() or 'General Technician',
                        'is_active': user.is_active,
                    }
                )
            return user

    def update(self, instance, validated_data):
        role = validated_data.pop('role', None)
        phone = validated_data.pop('phone', None)
        specialty = validated_data.pop('specialty', None)
        password = validated_data.pop('password', None)

        with transaction.atomic():
            for attr in ['username', 'email', 'first_name', 'last_name', 'is_active']:
                if attr in validated_data:
                    setattr(instance, attr, validated_data[attr])

            if role is not None:
                instance.is_staff = (role == UserRole.ADMIN)
                instance.is_superuser = (role == UserRole.ADMIN)

            if password:
                instance.set_password(password)

            instance.save()

            profile, _ = Profile.objects.get_or_create(user=instance)
            if role is not None:
                profile.role = role
            if phone is not None:
                profile.phone = phone
            profile.save()

            effective_role = profile.role
            if effective_role == UserRole.MECHANIC:
                full_name = f"{instance.first_name} {instance.last_name}".strip() or instance.username
                mech, created = Mechanic.objects.get_or_create(
                    user=instance,
                    defaults={
                        'name': full_name,
                        'phone': profile.phone or '01700000000',
                        'specialty': (specialty or '').strip() or 'General Technician',
                        'is_active': instance.is_active,
                    }
                )
                if not created:
                    mech.name = full_name
                    if phone is not None and phone:
                        mech.phone = phone
                    if specialty is not None and specialty.strip():
                        mech.specialty = specialty.strip()
                    mech.is_active = instance.is_active
                    mech.save()
            elif hasattr(instance, 'mechanic_profile') and instance.mechanic_profile:
                instance.mechanic_profile.is_active = False
                instance.mechanic_profile.save()

            return instance


class MechanicSerializer(serializers.ModelSerializer):
    active_jobs_count = serializers.SerializerMethodField()

    class Meta:
        model = Mechanic
        fields = ['id', 'name', 'phone', 'specialty', 'is_active', 'active_jobs_count']

    def get_active_jobs_count(self, obj):
        annotated = getattr(obj, 'annotated_active_jobs', None)
        if annotated is not None:
            return annotated
        return obj.assigned_items.filter(is_completed=False, record__status__in=[ServiceStatus.RECEIVED, ServiceStatus.IN_PROGRESS]).count()


class ServiceItemSerializer(serializers.ModelSerializer):
    mechanic_name = serializers.CharField(source='mechanic.name', read_only=True)
    mechanic_phone = serializers.CharField(source='mechanic.phone', read_only=True)
    item_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = ServiceItem
        fields = [
            'id', 'category', 'work_description', 'mechanic', 'mechanic_name',
            'mechanic_phone', 'parts_cost', 'service_charge', 'item_total', 'is_completed'
        ]


class ServiceRecordListSerializer(serializers.ModelSerializer):
    car_number = serializers.CharField(source='vehicle.car_number', read_only=True)
    owner_name = serializers.CharField(source='vehicle.owner_name', read_only=True)
    owner_phone = serializers.CharField(source='vehicle.owner_phone', read_only=True)
    vehicle_model = serializers.CharField(source='vehicle.vehicle_model', read_only=True)
    items_count = serializers.SerializerMethodField()
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)

    def get_items_count(self, obj):
        annotated = getattr(obj, 'annotated_items_count', None)
        if annotated is not None:
            return annotated
        return obj.items.count()

    class Meta:
        model = ServiceRecord
        fields = [
            'id', 'job_card_no', 'vehicle', 'car_number', 'owner_name', 'owner_phone',
            'vehicle_model', 'service_date', 'status', 'total_parts_cost', 'total_service_charge',
            'discount', 'grand_total', 'paid_amount', 'due_amount', 'payment_status',
            'payment_method', 'items_count', 'created_by_username', 'notes', 'created_at'
        ]


class ServiceRecordDetailSerializer(serializers.ModelSerializer):
    items = ServiceItemSerializer(many=True, required=False)
    car_number = serializers.CharField(source='vehicle.car_number', read_only=True)
    owner_name = serializers.CharField(source='vehicle.owner_name', read_only=True)
    owner_phone = serializers.CharField(source='vehicle.owner_phone', read_only=True)
    vehicle_model = serializers.CharField(source='vehicle.vehicle_model', read_only=True)
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = ServiceRecord
        fields = [
            'id', 'job_card_no', 'vehicle', 'car_number', 'owner_name', 'owner_phone',
            'vehicle_model', 'service_date', 'status', 'total_parts_cost', 'total_service_charge',
            'discount', 'grand_total', 'paid_amount', 'due_amount', 'payment_status',
            'payment_method', 'items', 'notes', 'created_by_username', 'created_at', 'updated_at'
        ]

    def create(self, validated_data):
        items_data = validated_data.pop('items', [])
        # Also check raw request data if serializer didn't parse items
        if not items_data and 'request' in self.context:
            items_data = self.context['request'].data.get('items', [])
        
        with transaction.atomic():
            record = ServiceRecord.objects.create(**validated_data)
            
            for item in items_data:
                if isinstance(item, dict):
                    mechanic_id = item.get('mechanic')
                    # If mechanic is an object or id
                    if hasattr(mechanic_id, 'id'):
                        mechanic = mechanic_id
                    else:
                        mechanic = Mechanic.objects.filter(id=mechanic_id).first() if mechanic_id else None
                    
                    ServiceItem.objects.create(
                        record=record,
                        category=item.get('category'),
                        work_description=item.get('work_description', ''),
                        mechanic=mechanic,
                        parts_cost=item.get('parts_cost', 0),
                        service_charge=item.get('service_charge', 0),
                        is_completed=item.get('is_completed', False)
                    )
            
            record.calculate_totals()
            record.save()
            return record

    def update(self, instance, validated_data):
        items_data = validated_data.pop('items', None)
        if items_data is None and 'request' in self.context and 'items' in self.context['request'].data:
            items_data = self.context['request'].data.get('items', [])
        
        with transaction.atomic():
            for attr, val in validated_data.items():
                setattr(instance, attr, val)
            
            if items_data is not None:
                instance.items.all().delete()
                for item in items_data:
                    mechanic_id = item.get('mechanic')
                    if hasattr(mechanic_id, 'id'):
                        mechanic = mechanic_id
                    else:
                        mechanic = Mechanic.objects.filter(id=mechanic_id).first() if mechanic_id else None
                    
                    ServiceItem.objects.create(
                        record=instance,
                        category=item.get('category'),
                        work_description=item.get('work_description', ''),
                        mechanic=mechanic,
                        parts_cost=item.get('parts_cost', 0),
                        service_charge=item.get('service_charge', 0),
                        is_completed=item.get('is_completed', False)
                    )
            
            instance.calculate_totals()
            instance.save()
            return instance


class VehicleSerializer(serializers.ModelSerializer):
    total_services_count = serializers.SerializerMethodField()
    last_service_date = serializers.SerializerMethodField()
    total_spent = serializers.SerializerMethodField()
    total_due = serializers.SerializerMethodField()

    class Meta:
        model = Vehicle
        fields = [
            'id', 'car_number', 'owner_name', 'owner_phone', 'vehicle_model',
            'notes', 'total_services_count', 'last_service_date', 'total_spent', 'total_due',
            'created_at', 'updated_at'
        ]

    def get_total_services_count(self, obj):
        if hasattr(obj, 'annotated_services_count'):
            return obj.annotated_services_count
        return obj.service_records.count()

    def get_last_service_date(self, obj):
        if hasattr(obj, 'annotated_last_service'):
            return obj.annotated_last_service
        latest = obj.service_records.order_by('-service_date').first()
        return latest.service_date if latest else None

    def get_total_spent(self, obj):
        if hasattr(obj, 'annotated_total_spent'):
            return obj.annotated_total_spent
        return sum(rec.grand_total for rec in obj.service_records.all())

    def get_total_due(self, obj):
        if hasattr(obj, 'annotated_total_due'):
            return obj.annotated_total_due
        return sum(rec.due_amount for rec in obj.service_records.all())


class VehicleDetailSerializer(VehicleSerializer):
    service_history = ServiceRecordListSerializer(source='service_records', many=True, read_only=True)

    class Meta(VehicleSerializer.Meta):
        fields = VehicleSerializer.Meta.fields + ['service_history']
