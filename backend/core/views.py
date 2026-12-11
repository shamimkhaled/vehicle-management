import os
from rest_framework import viewsets, status, generics, permissions
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from django.db.models import Q, Sum, Count, F, Max, DecimalField
from django.db.models.functions import Coalesce, TruncMonth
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
    queryset = ServiceRecord.objects.select_related('vehicle', 'created_by').all()

    def get_serializer_class(self):
        if self.action in ['retrieve', 'create', 'update', 'partial_update']:
            return ServiceRecordDetailSerializer
        return ServiceRecordListSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        if self.action == 'list':
            # Prefetch only this page's items (LIMIT applies first) so
            # items_count comes from the cache; fetching mechanics too
            # would be wasted — the list serializer never reads them.
            # (Annotating Count('items') instead forces a GROUP BY over
            # the whole table before LIMIT and measured slower.)
            qs = qs.prefetch_related('items')
        else:
            qs = qs.prefetch_related('items__mechanic')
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
    serializer_class = MechanicSerializer
    pagination_class = None

    def get_queryset(self):
        # Annotate active_jobs_count in SQL (was 1 query per mechanic).
        return Mechanic.objects.annotate(
            annotated_active_jobs=Count(
                'assigned_items',
                filter=Q(
                    assigned_items__is_completed=False,
                    assigned_items__record__status__in=[
                        ServiceStatus.RECEIVED, ServiceStatus.IN_PROGRESS,
                    ],
                ),
            )
        )

    @action(detail=True, methods=['GET'])
    def tasks(self, request, pk=None):
        # Cap the queue: pending newest first (max 200) + latest 50 completed.
        # Previously this returned every item ever assigned (2.7 MB / 6k rows
        # on the demo DB), blocking the mechanic portal for seconds.
        mechanic = self.get_object()
        fields = (
            'id', 'category', 'work_description', 'parts_cost', 'service_charge',
            'is_completed', 'record__job_card_no', 'record__vehicle__car_number',
            'record__vehicle__owner_name', 'record__vehicle__owner_phone',
            'record__service_date', 'record__status',
        )
        base = mechanic.assigned_items.values(*fields)
        pending = list(base.filter(is_completed=False).order_by('-record__service_date', '-id')[:200])
        completed = list(base.filter(is_completed=True).order_by('-record__service_date', '-id')[:50])
        data = []
        for it in pending + completed:
            data.append({
                'item_id': it['id'],
                'category': it['category'],
                'work_description': it['work_description'],
                'parts_cost': it['parts_cost'],
                'service_charge': it['service_charge'],
                'is_completed': it['is_completed'],
                'job_card_no': it['record__job_card_no'],
                'car_number': it['record__vehicle__car_number'],
                'owner_name': it['record__vehicle__owner_name'],
                'owner_phone': it['record__vehicle__owner_phone'],
                'service_date': it['record__service_date'],
                'record_status': it['record__status'],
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
    zero = Decimal('0.00')
    active_statuses = [ServiceStatus.RECEIVED, ServiceStatus.IN_PROGRESS]

    # 1. KPI Cards — one conditional aggregate instead of six queries.
    # On Vercel each query is a Neon round-trip (~50ms+), so query count
    # dominates latency far more than rows scanned.
    kpi = ServiceRecord.objects.aggregate(
        cars_today=Count('id', filter=Q(service_date=today)),
        cars_month=Count('id', filter=Q(service_date__gte=start_of_month)),
        revenue_today=Coalesce(Sum('paid_amount', filter=Q(service_date=today)), zero),
        revenue_month=Coalesce(Sum('paid_amount', filter=Q(service_date__gte=start_of_month)), zero),
        total_due=Coalesce(Sum('due_amount'), zero),
        active_jobs=Count('id', filter=Q(status__in=active_statuses)),
    )

    # 2. 7 Categories Breakdown (Single SQL GROUP BY query for 20K+ scale)
    categories = [cat.value for cat in ServiceCategory]
    cat_agg_qs = ServiceItem.objects.values('category').annotate(
        cnt=Count('id'),
        rev=Coalesce(
            Sum(F('parts_cost') + F('service_charge')),
            zero,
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

    # 3. Monthly Income Graph (past 6 months) — one GROUP BY TruncMonth
    # query instead of 18 (2 aggregates + count per month).
    month_starts = []
    y, m = today.year, today.month
    for _ in range(6):
        month_starts.append((y, m))
        m -= 1
        if m == 0:
            y, m = y - 1, 12
    month_starts.reverse()
    graph_start = month_starts[0]
    from datetime import date as _date
    monthly_rows = (
        ServiceRecord.objects.filter(
            service_date__gte=_date(graph_start[0], graph_start[1], 1)
        )
        .annotate(month=TruncMonth('service_date'))
        .values('month')
        .annotate(
            revenue=Coalesce(Sum('paid_amount'), zero),
            billed=Coalesce(Sum('grand_total'), zero),
            cars_count=Count('id'),
        )
        .order_by('month')
    )
    monthly_map = {
        (row['month'].year, row['month'].month): row for row in monthly_rows if row['month']
    }
    monthly_stats = []
    for (yy, mm) in month_starts:
        first = _date(yy, mm, 1)
        row = monthly_map.get((yy, mm))
        monthly_stats.append({
            'month': first.strftime('%b %Y'),
            'revenue': float(row['revenue']) if row else 0.0,
            'billed': float(row['billed']) if row else 0.0,
            'cars_count': row['cars_count'] if row else 0,
        })

    # 4. Recent Service Log — flat values() (1 query) + one items query
    # for categories/mechanics, grouped in Python.
    recent_rows = list(
        ServiceRecord.objects.order_by('-created_at').values(
            'id', 'job_card_no', 'status', 'payment_status',
            'grand_total', 'paid_amount', 'due_amount', 'service_date',
            'vehicle__car_number', 'vehicle__owner_name',
        )[:10]
    )
    recent_logs = []
    item_rows = ServiceItem.objects.filter(record_id__in=[r['id'] for r in recent_rows]).values(
        'record_id', 'category', 'mechanic__name'
    )
    items_by_record = {}
    for it in item_rows:
        bucket = items_by_record.setdefault(it['record_id'], {'categories': set(), 'mechanics': set()})
        bucket['categories'].add(it['category'])
        if it['mechanic__name']:
            bucket['mechanics'].add(it['mechanic__name'])
    for r in recent_rows:
        bucket = items_by_record.get(r['id'], {'categories': set(), 'mechanics': set()})
        recent_logs.append({
            'id': r['id'],
            'job_card_no': r['job_card_no'],
            'car_number': r['vehicle__car_number'],
            'owner_name': r.get('vehicle__owner_name', ''),
            'categories': list(bucket['categories']),
            'mechanics': list(bucket['mechanics']),
            'grand_total': float(r['grand_total']),
            'paid_amount': float(r['paid_amount']),
            'due_amount': float(r['due_amount']),
            'status': r['status'],
            'payment_status': r['payment_status'],
            'service_date': r['service_date'].strftime('%Y-%m-%d') if r['service_date'] else '',
        })

    # 5. Top Mechanics — flat values() with conditional counts (1 query)
    top_mechanics = list(
        Mechanic.objects.annotate(
            completed_jobs=Count('assigned_items', filter=Q(assigned_items__is_completed=True)),
            total_jobs=Count('assigned_items'),
        ).order_by('-completed_jobs').values('id', 'name', 'specialty', 'completed_jobs', 'total_jobs')[:5]
    )

    return Response({
        'kpis': {
            'cars_serviced_today': kpi['cars_today'],
            'cars_serviced_month': kpi['cars_month'],
            'revenue_today': float(kpi['revenue_today']),
            'revenue_month': float(kpi['revenue_month']),
            'total_due': float(kpi['total_due']),
            'active_jobs': kpi['active_jobs']
        },
        'category_analytics': category_data,
        'monthly_revenue': monthly_stats,
        'recent_services': recent_logs,
        'top_mechanics': top_mechanics
    })
