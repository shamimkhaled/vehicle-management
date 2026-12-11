from rest_framework import permissions
from .models import UserRole

class IsAdminRole(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_superuser:
            return True
        return hasattr(request.user, 'profile') and request.user.profile.role == UserRole.ADMIN

class IsManagerOrAdminRole(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_superuser:
            return True
        if not hasattr(request.user, 'profile'):
            return False
        return request.user.profile.role in [UserRole.ADMIN, UserRole.MANAGER]

class IsMechanicOrAboveRole(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return True
