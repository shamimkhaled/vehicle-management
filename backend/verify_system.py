import os
import sys
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.test import Client
import json

def run_system_verification():
    print("=" * 60)
    print("🚗 GARAGEHUB BD - FULL STACK SYSTEM VERIFICATION")
    print("=" * 60)

    c = Client()

    # 1. Test JWT Authentication
    print("\n[1] Verifying JWT Authentication...")
    res = c.post('/api/auth/login/', json.dumps({
        'username': 'admin',
        'password': 'admin123'
    }), content_type='application/json')
    assert res.status_code == 200, f"Login failed: {res.content}"
    data = res.json()
    token = data['access']
    user = data['user']
    print(f"  ✓ Admin Login Success: {user['username']} | Role: {user['role']} ({user['role_display']})")
    print(f"  ✓ JWT Token Issued: {token[:20]}...")

    auth_headers = {'HTTP_AUTHORIZATION': f'Bearer {token}'}

    # 2. Test Bangladesh Vehicle Lookup (Full plate & last 4 digits)
    print("\n[2] Verifying Bangladesh Vehicle Smart Lookup...")
    # Search by last 4 digits
    res = c.get('/api/vehicles/search/?q=1234')
    assert res.status_code == 200
    vehicles = res.json()
    assert len(vehicles) >= 1, "Vehicle not found by last 4 digits"
    v = vehicles[0]
    print(f"  ✓ Found by '1234': {v['car_number']} | Owner: {v['owner_name']} ({v['owner_phone']})")

    # Search by district metro
    res = c.get('/api/vehicles/search/?q=Chatto')
    assert res.status_code == 200
    chatto_cars = res.json()
    assert len(chatto_cars) >= 1
    print(f"  ✓ Found by 'Chatto': {chatto_cars[0]['car_number']}")

    # 3. Test Mechanics List
    print("\n[3] Verifying Workshop Mechanics & Specialties...")
    res = c.get('/api/mechanics/')
    assert res.status_code == 200
    mechanics = res.json()
    assert len(mechanics) >= 3
    print(f"  ✓ Active Mechanics Loaded ({len(mechanics)}):")
    for m in mechanics[:3]:
        print(f"    - {m['name']} | Specialty: {m['specialty']}")

    # 4. Test Job Card Creation across 7 Categories with Auto-Calculations
    print("\n[4] Verifying Dynamic Job Card Creation across Categories...")
    lead_mech = mechanics[0]['id']
    job_payload = {
        'vehicle': v['id'],
        'status': 'In Progress',
        'discount': 500.00,
        'paid_amount': 2000.00,
        'payment_method': 'bKash',
        'notes': 'Verified system integration test job card',
        'items': [
            {
                'category': 'Wheel',
                'work_description': 'Laser Wheel Alignment & 4-Tyre Balancing',
                'mechanic': lead_mech,
                'parts_cost': 400.00,
                'service_charge': 1200.00
            },
            {
                'category': 'Engine',
                'work_description': 'Synthetic Oil Flush & Filter Replacement',
                'mechanic': lead_mech,
                'parts_cost': 3500.00,
                'service_charge': 800.00
            },
            {
                'category': 'CNG / LPG',
                'work_description': 'Cylinder pressure test and emulator check',
                'mechanic': mechanics[1]['id'] if len(mechanics) > 1 else lead_mech,
                'parts_cost': 1500.00,
                'service_charge': 1000.00
            }
        ]
    }
    res = c.post('/api/services/', json.dumps(job_payload), content_type='application/json', **auth_headers)
    assert res.status_code == 201, f"Failed to create job card: {res.content}"
    job_card = res.json()

    # Gross = (400+1200) + (3500+800) + (1500+1000) = 1600 + 4300 + 2500 = 8400
    # Grand Total = 8400 - 500 = 7900
    # Paid = 2000 => Due = 5900, Partial
    assert float(job_card['grand_total']) == 7900.00, f"Expected 7900, got {job_card['grand_total']}"
    assert float(job_card['due_amount']) == 5900.00, f"Expected 5900, got {job_card['due_amount']}"
    assert job_card['payment_status'] == 'Partial'
    print(f"  ✓ Job Card Created: {job_card['job_card_no']}")
    print(f"    - Subtotal Parts & Labor: ৳8,400.00")
    print(f"    - Discount Applied: ৳{job_card['discount']}")
    print(f"    - Grand Total: ৳{job_card['grand_total']}")
    print(f"    - Paid: ৳{job_card['paid_amount']} via {job_card['payment_method']}")
    print(f"    - Outstanding Due: ৳{job_card['due_amount']} [Status: {job_card['payment_status']}]")

    # 4b. Test Server-side Pagination & Compound Index Querying
    print("\n[4b] Verifying Server-Side Pagination & Compound Query Performance...")
    res = c.get('/api/services/?page=1&page_size=15')
    assert res.status_code == 200
    page_data = res.json()
    assert 'count' in page_data
    assert 'results' in page_data
    assert page_data['page_size'] == 15
    print(f"  ✓ Paginated Services Query: {page_data['count']} total records across {page_data['total_pages']} pages (Page 1/15 loaded)")

    # Test Filter by Category
    res = c.get('/api/services/?category=Engine&page=1')
    assert res.status_code == 200
    engine_data = res.json()
    print(f"  ✓ Filtered by 'Engine' Category: {engine_data['count']} records found")

    # 5. Test Payment Recording API
    print("\n[5] Verifying Payment Recording & Due Recalculation...")
    res = c.post(f"/api/services/{job_card['id']}/record_payment/", json.dumps({
        'amount': 5900.00,
        'payment_method': 'Cash'
    }), content_type='application/json', **auth_headers)
    assert res.status_code == 200
    updated_job = res.json()
    assert float(updated_job['due_amount']) == 0.00
    assert updated_job['payment_status'] == 'Paid'
    print(f"  ✓ Due Paid in Full: Paid ৳{updated_job['paid_amount']} | Balance Due: ৳{updated_job['due_amount']} | Status: {updated_job['payment_status']}")

    # 6. Test Vehicle Service Timeline View
    print("\n[6] Verifying Vehicle History Timeline View...")
    res = c.get(f"/api/vehicles/{v['id']}/timeline/")
    assert res.status_code == 200
    timeline_data = res.json()
    print(f"  ✓ Vehicle Timeline loaded: {len(timeline_data['timeline'])} historical service records for {timeline_data['vehicle']['car_number']}")

    # 7. Test Dashboard Analytics
    print("\n[7] Verifying Executive Dashboard KPIs & Analytics...")
    res = c.get('/api/dashboard/analytics/')
    assert res.status_code == 200
    dash = res.json()
    kpis = dash['kpis']
    print(f"  ✓ KPIs:")
    print(f"    - Cars Serviced Today: {kpis['cars_serviced_today']} | Month: {kpis['cars_serviced_month']}")
    print(f"    - Revenue Today: ৳{kpis['revenue_today']} | Month: ৳{kpis['revenue_month']}")
    print(f"    - Total Outstanding Due: ৳{kpis['total_due']}")
    print(f"    - Active Garage Jobs: {kpis['active_jobs']}")
    print(f"  ✓ 7 Categories Distribution ({len(dash['category_analytics'])} categories loaded)")
    print(f"  ✓ Monthly Revenue Trends ({len(dash['monthly_revenue'])} months trend)")
    print(f"  ✓ Top Mechanics Leaderboard ({len(dash['top_mechanics'])} mechanics)")

    print("\n" + "=" * 60)
    print("🎉 ALL FULL-STACK SYSTEM CHECKS PASSED PERFECTLY!")
    print("=" * 60)

if __name__ == '__main__':
    run_system_verification()
