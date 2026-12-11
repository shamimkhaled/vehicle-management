import os
from rest_framework import viewsets, status, generics, permissions
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from django.db.models import Q, Sum, Count, F, Max, DecimalField
from django.db.models.functions import Coalesce
from django.utils import timezone
from datetime import timedelta
from decimal import Decimal
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from django.contrib.auth.models import User
from .models import (
    UserRole, Profile, Mechanic, Vehicle, ServiceRecord, ServiceItem,
    ServiceCategory, ServiceStatus, PaymentStatus
)
from .permissions import IsAdminRole
from .serializers import (
    UserSerializer, StaffUserManageSerializer, MechanicSerializer, ServiceItemSerializer,
    ServiceRecordListSerializer, ServiceRecordDetailSerializer,
    VehicleSerializer, VehicleDetailSerializer
)


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        default_role = UserRole.ADMIN if self.user.is_superuser else UserRole.MANAGER
        profile, _ = Profile.objects.get_or_create(user=self.user, defaults={'role': default_role})
        data['user'] = UserSerializer(self.user).data
        return data


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def current_user_view(request):
    serializer = UserSerializer(request.user)
    return Response(serializer.data)


class StaffUserViewSet(viewsets.ModelViewSet):
    """
    Super Admin / Owner exclusive endpoint to dynamically create, update,
    assign roles (ADMIN, MANAGER, MECHANIC), reset passwords, or deactivate staff accounts.
    """
    queryset = User.objects.select_related('profile', 'mechanic_profile').order_by('-date_joined')
    serializer_class = StaffUserManageSerializer
    permission_classes = [IsAdminRole]
    pagination_class = None

    def get_queryset(self):
        qs = super().get_queryset()
        role = self.request.query_params.get('role')
        search = self.request.query_params.get('search')
        if role and role != 'ALL':
            qs = qs.filter(profile__role=role)
        if search:
            qs = qs.filter(
                Q(username__icontains=search) |
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(email__icontains=search) |
                Q(profile__phone__icontains=search)
            )
        return qs

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.id == request.user.id:
            return Response(
                {'detail': 'You cannot delete your own active Super Admin account.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().destroy(request, *args, **kwargs)


class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all()
    
    def get_serializer_class(self):
        if self.action == 'retrieve':
            return VehicleDetailSerializer
        return VehicleSerializer

    def get_queryset(self):
        qs = super().get_queryset().annotate(
            annotated_services_count=Count('service_records', distinct=True),
            annotated_last_service=Max('service_records__service_date'),
            annotated_total_spent=Coalesce(
                Sum('service_records__grand_total'),
                Decimal('0.00'),
                output_field=DecimalField(max_digits=12, decimal_places=2)
            ),
            annotated_total_due=Coalesce(
                Sum('service_records__due_amount'),
                Decimal('0.00'),
                output_field=DecimalField(max_digits=12, decimal_places=2)
            ),
        )
        search_param = self.request.query_params.get('search')
        due_only = self.request.query_params.get('due_only')
        ordering = self.request.query_params.get('ordering')
        if search_param:
            clean_q = search_param.strip().upper()
            qs = qs.filter(
                Q(car_number__icontains=clean_q) |
                Q(owner_phone__icontains=search_param) |
                Q(owner_name__icontains=search_param) |
                Q(vehicle_model__icontains=search_param)
            )
        if due_only in ('1', 'true', 'True'):
            qs = qs.filter(annotated_total_due__gt=Decimal('0.00'))
        allowed_ordering = {
            '-created_at': '-created_at',
            'car_number': 'car_number',
            '-total_spent': '-annotated_total_spent',
            '-total_due': '-annotated_total_due',
            '-services': '-annotated_services_count',
        }
        if ordering in allowed_ordering:
            qs = qs.order_by(allowed_ordering[ordering])
        return qs

    @action(detail=False, methods=['GET'])
    def search(self, request):
        """
        Fast autocomplete search for Bangladesh car plate numbers or owner phone/name.
        Allows searching by:
        - Full plate (e.g. 'Dhaka Metro-Ga-15-1234')
        - Last 4 digits (e.g. '1234')
        - Owner phone (e.g. '017...')
        """
        query = request.query_params.get('q', '').strip()
        if not query:
            return Response([])

        clean_q = query.upper()
        vehicles = self.get_queryset().filter(
            Q(car_number__icontains=clean_q) |
            Q(owner_phone__icontains=query) |
            Q(owner_name__icontains=query)
        )[:15]

        serializer = VehicleSerializer(vehicles, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['GET'])
    def timeline(self, request, pk=None):
        vehicle = self.get_object()
        records = vehicle.service_records.prefetch_related('items__mechanic').order_by('-service_date', '-created_at')
        serializer = ServiceRecordDetailSerializer(records, many=True)
        return Response({
            'vehicle': VehicleSerializer(vehicle).data,
            'timeline': serializer.data
        })


class ServiceRecordViewSet(viewsets.ModelViewSet):
    queryset = ServiceRecord.objects.select_related('vehicle', 'created_by').prefetch_related('items__mechanic').all()

    def get_serializer_class(self):
        if self.action in ['retrieve', 'create', 'update', 'partial_update']:
            return ServiceRecordDetailSerializer
        return ServiceRecordListSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        status_param = self.request.query_params.get('status')
        payment_param = self.request.query_params.get('payment_status')
        category_param = self.request.query_params.get('category')
        vehicle_param = self.request.query_params.get('vehicle_id')
        search_param = self.request.query_params.get('search')
        date_param = self.request.query_params.get('date')

        ordering = self.request.query_params.get('ordering')
        if status_param:
            qs = qs.filter(status=status_param)
        if payment_param:
            qs = qs.filter(payment_status=payment_param)
        if category_param:
            qs = qs.filter(items__category=category_param).distinct()
        if vehicle_param:
            qs = qs.filter(vehicle_id=vehicle_param)
        if date_param:
            qs = qs.filter(service_date=date_param)
        if search_param:
            qs = qs.filter(
                Q(job_card_no__icontains=search_param) |
                Q(vehicle__car_number__icontains=search_param) |
                Q(vehicle__owner_name__icontains=search_param) |
                Q(vehicle__owner_phone__icontains=search_param)
            )
        allowed_ordering = {
            '-service_date': ('-service_date', '-created_at'),
            'service_date': ('service_date', 'created_at'),
            '-grand_total': ('-grand_total',),
            '-due_amount': ('-due_amount',),
        }
        if ordering in allowed_ordering:
            qs = qs.order_by(*allowed_ordering[ordering])
        return qs

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(created_by=user)

    @action(detail=True, methods=['POST'])
    def update_status(self, request, pk=None):
        record = self.get_object()
        new_status = request.data.get('status')
        if new_status in ServiceStatus.values:
            record.status = new_status
            record.save()
            return Response(ServiceRecordDetailSerializer(record).data)
        return Response({'error': 'Invalid status'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['POST'])
    def record_payment(self, request, pk=None):
        record = self.get_object()
        amount_raw = request.data.get('amount', 0)
        amount = Decimal(str(amount_raw))
        payment_method = request.data.get('payment_method', record.payment_method or 'Cash')
        
        record.paid_amount += amount
        record.payment_method = payment_method
        record.calculate_totals()
        record.save()
        
        return Response(ServiceRecordDetailSerializer(record).data)


class ServiceItemViewSet(viewsets.ModelViewSet):
    queryset = ServiceItem.objects.select_related('record', 'mechanic').all()
    serializer_class = ServiceItemSerializer

    @action(detail=True, methods=['POST'])
    def toggle_complete(self, request, pk=None):
        item = self.get_object()
        item.is_completed = not item.is_completed
        item.save()
        return Response(ServiceItemSerializer(item).data)


class MechanicViewSet(viewsets.ModelViewSet):
    queryset = Mechanic.objects.all()
    serializer_class = MechanicSerializer
    pagination_class = None

    @action(detail=True, methods=['GET'])
    def tasks(self, request, pk=None):
        mechanic = self.get_object()
        items = mechanic.assigned_items.select_related('record__vehicle').order_by('-record__service_date')
        data = []
        for it in items:
            data.append({
                'item_id': it.id,
                'category': it.category,
                'work_description': it.work_description,
                'parts_cost': it.parts_cost,
                'service_charge': it.service_charge,
                'is_completed': it.is_completed,
                'job_card_no': it.record.job_card_no,
                'car_number': it.record.vehicle.car_number,
                'owner_name': it.record.vehicle.owner_name,
                'owner_phone': it.record.vehicle.owner_phone,
                'service_date': it.record.service_date,
                'record_status': it.record.status,
            })
        return Response(data)


@api_view(['POST'])
def setup_demo_seed(request):
    """
    One-click database migration & demo data seeder for Vercel Serverless deployments.
    Protected by SETUP_TOKEN env var (defaults to 'garagehub-demo-setup').
    """
    from django.core.management import call_command
    expected_token = os.environ.get('SETUP_TOKEN', 'garagehub-demo-setup')
    provided_token = request.headers.get('X-Setup-Token') or request.data.get('token') or request.query_params.get('token')
    if provided_token != expected_token:
        return Response({'detail': 'Invalid setup token.'}, status=status.HTTP_403_FORBIDDEN)

    call_command('migrate', interactive=False)
    existing = Vehicle.objects.count()
    if existing < 10:
        call_command('seed_data', bulk=300)
    return Response({
        'status': 'ok',
        'vehicles_count': Vehicle.objects.count(),
        'services_count': ServiceRecord.objects.count(),
    })


@api_view(['GET'])
def dashboard_analytics(request):
    """
    Computes dashboard analytics:
    - Quick KPI Cards (Cars Serviced Today/Month, Revenue, Dues, Active Jobs)
    - 7 Service Categories breakdown
    - Monthly Revenue comparison
    - Recent service logs & Top mechanics
    """
    today = timezone.now().date()
    start_of_month = today.replace(day=1)
    
    # 1. KPI Cards
    cars_today = ServiceRecord.objects.filter(service_date=today).count()
    cars_month = ServiceRecord.objects.filter(service_date__gte=start_of_month).count()
    
    rev_today_ag = ServiceRecord.objects.filter(service_date=today).aggregate(Sum('paid_amount'))
    revenue_today = rev_today_ag['paid_amount__sum'] or 0.00
    
    rev_month_ag = ServiceRecord.objects.filter(service_date__gte=start_of_month).aggregate(Sum('paid_amount'))
    revenue_month = rev_month_ag['paid_amount__sum'] or 0.00
    
    due_ag = ServiceRecord.objects.aggregate(Sum('due_amount'))
    total_due = due_ag['due_amount__sum'] or 0.00
    
    active_jobs = ServiceRecord.objects.filter(
        status__in=[ServiceStatus.RECEIVED, ServiceStatus.IN_PROGRESS]
    ).count()

    # 2. 7 Categories Breakdown (Single SQL GROUP BY query for 20K+ scale)
    categories = [cat.value for cat in ServiceCategory]
    cat_agg_qs = ServiceItem.objects.values('category').annotate(
        cnt=Count('id'),
        rev=Coalesce(
            Sum(F('parts_cost') + F('service_charge')),
            Decimal('0.00'),
            output_field=DecimalField(max_digits=14, decimal_places=2)
        )
    )
    cat_map = {row['category']: (row['cnt'], float(row['rev'])) for row in cat_agg_qs}
    category_data = []
    for cat in categories:
        cnt, rev = cat_map.get(cat, (0, 0.0))
        category_data.append({
            'category': cat,
            'count': cnt,
            'total_amount': rev
        })

    # 3. Monthly Income Graph (Past 6 months)
    monthly_stats = []
    for i in range(5, -1, -1):
        target_month_date = today - timedelta(days=i * 30)
        m_start = target_month_date.replace(day=1)
        next_month = (m_start + timedelta(days=32)).replace(day=1)
        
        m_records = ServiceRecord.objects.filter(service_date__gte=m_start, service_date__lt=next_month)
        m_paid = m_records.aggregate(Sum('paid_amount'))['paid_amount__sum'] or 0.00
        m_billed = m_records.aggregate(Sum('grand_total'))['grand_total__sum'] or 0.00
        
        monthly_stats.append({
            'month': m_start.strftime('%b %Y'),
            'revenue': float(m_paid),
            'billed': float(m_billed),
            'cars_count': m_records.count()
        })

    # 4. Recent Service Log (5-10 records)
    recent_records = ServiceRecord.objects.select_related('vehicle').prefetch_related('items__mechanic').order_by('-created_at')[:10]
    recent_logs = []
    for r in recent_records:
        mechanics = list({it.mechanic.name for it in r.items.all() if it.mechanic})
        categories_used = list({it.category for it in r.items.all()})
        recent_logs.append({
            'id': r.id,
            'job_card_no': r.job_card_no,
            'car_number': r.vehicle.car_number,
            'owner_name': r.vehicle.owner_name,
            'categories': categories_used,
            'mechanics': mechanics,
            'grand_total': float(r.grand_total),
            'paid_amount': float(r.paid_amount),
            'due_amount': float(r.due_amount),
            'status': r.status,
            'payment_status': r.payment_status,
            'service_date': r.service_date.strftime('%Y-%m-%d')
        })

    # 5. Top Mechanics
    mechanics_qs = Mechanic.objects.annotate(
        completed_count=Count('assigned_items', filter=Q(assigned_items__is_completed=True)),
        total_items=Count('assigned_items')
    ).order_by('-completed_count')[:5]

    top_mechanics = []
    for m in mechanics_qs:
        top_mechanics.append({
            'id': m.id,
            'name': m.name,
            'specialty': m.specialty,
            'completed_jobs': m.completed_count,
            'total_jobs': m.total_items
        })

    return Response({
        'kpis': {
            'cars_serviced_today': cars_today,
            'cars_serviced_month': cars_month,
            'revenue_today': float(revenue_today),
            'revenue_month': float(revenue_month),
            'total_due': float(total_due),
            'active_jobs': active_jobs
        },
        'category_analytics': category_data,
        'monthly_revenue': monthly_stats,
        'recent_services': recent_logs,
        'top_mechanics': top_mechanics
    })
