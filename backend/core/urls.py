from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    CustomTokenObtainPairView, current_user_view, StaffUserViewSet, VehicleViewSet,
    ServiceRecordViewSet, ServiceItemViewSet, MechanicViewSet, dashboard_analytics, setup_demo_seed
)

router = DefaultRouter()
router.register(r'staff', StaffUserViewSet, basename='staff')
router.register(r'vehicles', VehicleViewSet, basename='vehicle')
router.register(r'services', ServiceRecordViewSet, basename='service')
router.register(r'service-items', ServiceItemViewSet, basename='service-item')
router.register(r'mechanics', MechanicViewSet, basename='mechanic')

urlpatterns = [
    # Auth
    path('auth/login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/me/', current_user_view, name='current_user'),

    # Analytics Dashboard & Vercel Setup Hook
    path('dashboard/analytics/', dashboard_analytics, name='dashboard_analytics'),
    path('setup-demo/', setup_demo_seed, name='setup_demo_seed'),

    # ViewSets
    path('', include(router.urls)),
]
