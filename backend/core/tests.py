from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from decimal import Decimal
from core.models import Vehicle, Mechanic, ServiceRecord, ServiceItem, ServiceCategory, ServiceStatus, Profile, UserRole


class GarageAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='testmanager', password='password123')
        Profile.objects.create(user=self.user, role=UserRole.MANAGER)
        
        self.vehicle = Vehicle.objects.create(
            car_number='Dhaka Metro-Ga-15-1234',
            owner_name='Rahim Uddin',
            owner_phone='01711223344',
            vehicle_model='Toyota Premio 2018'
        )
        self.mechanic = Mechanic.objects.create(
            name='Master Jamal',
            phone='01811223344',
            specialty='Engine Specialist'
        )

    def test_jwt_login(self):
        res = self.client.post('/api/auth/login/', {'username': 'testmanager', 'password': 'password123'})
        self.assertEqual(res.status_code, 200)
        self.assertIn('access', res.data)
        self.assertEqual(res.data['user']['role'], 'MANAGER')

    def test_jwt_login_without_trailing_slash(self):
        # Vercel/Next strips the trailing slash (308) before Django sees
        # the request; the slash-less POST must still log in, not 500.
        res = self.client.post('/api/auth/login', {'username': 'testmanager', 'password': 'password123'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertIn('access', res.data)

    def test_mechanics_without_trailing_slash(self):
        res = self.client.get('/api/mechanics')
        self.assertEqual(res.status_code, 200)

    def test_vehicle_search_by_digits(self):
        res = self.client.get('/api/vehicles/search/?q=1234')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 1)
        self.assertEqual(res.data[0]['car_number'], 'DHAKA METRO-GA-15-1234')

    def test_create_job_card_with_items(self):
        payload = {
            'vehicle': self.vehicle.id,
            'status': 'Received',
            'discount': 200.00,
            'paid_amount': 1000.00,
            'payment_method': 'Cash',
            'notes': 'Test job card',
            'items': [
                {
                    'category': ServiceCategory.ENGINE,
                    'work_description': 'Oil change & filter',
                    'mechanic': self.mechanic.id,
                    'parts_cost': 3000.00,
                    'service_charge': 500.00
                },
                {
                    'category': ServiceCategory.WHEEL,
                    'work_description': 'Wheel balancing',
                    'mechanic': self.mechanic.id,
                    'parts_cost': 200.00,
                    'service_charge': 500.00
                }
            ]
        }
        res = self.client.post('/api/services/', payload, format='json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data['status'], 'Received')
        # Total parts = 3200, service = 1000, discount = 200 => grand_total = 4000
        # paid = 1000 => due = 3000, payment_status = Partial
        self.assertEqual(float(res.data['grand_total']), 4000.0)
        self.assertEqual(float(res.data['due_amount']), 3000.0)
        self.assertEqual(res.data['payment_status'], 'Partial')

    def test_dashboard_analytics_endpoint(self):
        res = self.client.get('/api/dashboard/analytics/')
        self.assertEqual(res.status_code, 200)
        self.assertIn('kpis', res.data)
        self.assertIn('category_analytics', res.data)
        self.assertEqual(len(res.data['category_analytics']), 7)
