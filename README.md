# GarageHub BD — Vehicle Maintenance & Service History PWA

A full-stack, production-grade **Vehicle Maintenance & Workshop Service History Management PWA** built specifically according to the SRS specification for automobile garages and fleet operations in Bangladesh.

---

## 🛠️ Tech Stack & Architecture

- **Backend**: Python 3.14 / Django 6.1+ / Django REST Framework (DRF)
  - **Authentication**: JWT with `djangorestframework-simplejwt` (Access & Refresh tokens)
  - **Database**: B-Tree indexed on `car_number`, `owner_phone`, `service_date`
  - **API Modules**:
    - `/api/auth/` (Login, token refresh, current user profile)
    - `/api/vehicles/` (Bangladesh plate lookup, last 4 digits lookup, reverse-chronological service timeline)
    - `/api/services/` (Atomic job card creation with multi-category items, payment recording, status workflow)
    - `/api/mechanics/` (Mechanic profiles, assigned queue, status toggles)
    - `/api/dashboard/analytics/` (Executive KPI cards, 7 category distribution, monthly revenue trend)
- **Frontend**: Next.js 16 (App Router) / React 19 / TypeScript / Tailwind CSS
  - **PWA Features**: Service Worker (`/sw.js`), Web App Manifest (`/manifest.json`), Offline LocalStorage fallback, Install prompt banner
  - **Icons**: Lucide Icons
  - **Plate Keypad**: Dedicated Bangladesh Metro license plate selector (`Dhaka Metro-Ga-15-XXXX`)

---

## 🚀 Quick Start Guide

### 1. Run Everything (One Command)
```bash
./run_dev.sh
```
This automatically migrates the database, seeds demo Bangladesh workshop data, starts DRF on `http://localhost:8000`, and launches the Next.js PWA on `http://localhost:3000`.

### 2. Manual Start

#### Backend
```bash
cd backend
source venv/bin/activate
python manage.py migrate
python manage.py seed_data
python manage.py runserver 8000
```

#### Frontend
```bash
cd frontend
npm run dev
# Open http://localhost:3000 in your browser or tablet
```

---

## 👥 Default Demo Credentials (RBAC)

| Role | Username | Password | Purpose |
| :--- | :--- | :--- | :--- |
| **Super Admin / Owner** | `admin` | `admin123` | Full financial accounts, P&L, technician performance, analytics |
| **Manager / Receptionist** | `manager` | `manager123` | Vehicle intake, job cards across 7 categories, receiving cash/bKash, invoice printing |
| **Lead Mechanic / Tech** | `mechanic` | `mechanic123` | Mobile view of assigned jobs, one-tap task completion |

---

## 📋 Features Implemented (from SRS)

1. **Bangladesh Vehicle Smart Lookup**:
   - Search by full plate (`Dhaka Metro-Ga-15-1234`), last 4 digits (`1234`), customer name, or phone.
   - Built-in **BD License Plate Builder Keypad** for fast touch entry.
2. **7 Core Job Card Categories**:
   - 🛞 **Wheel**: Tires, laser alignment, wheel balancing, nitrogen
   - 🪟 **Glass**: Windshield, window glass, wiper blades
   - ⚙️ **Engine**: Periodic servicing, synthetic oil, filter, tuning
   - 🎨 **Color**: Denting, spray painting, scratch touch-ups
   - ⛽ **CNG / LPG**: Gas kit servicing, cylinder testing, pressure valves
   - ⛽ **Fuel**: Fuel pump, injector cleaning, line overhauling
   - 🏎️ **Chassis**: Suspension, bushings, shock absorbers, brakes
3. **Billing & Due Tracking**:
   - Itemized parts cost and labor charges.
   - Auto-computed subtotal, discount, grand total, paid amount, and outstanding dues (`Paid`, `Partial`, `Due`).
   - Supports Cash, bKash, Nagad, POS Card, Bank transfer.
4. **Service History Timeline View**:
   - Reverse-chronological timeline per vehicle.
   - Expandable line items with mechanic badges, bills, and one-click printable invoice.
5. **Executive Dashboard**:
   - Top Quick Search Bar
   - 4 KPI Summary Cards (Today & Month Cars Serviced, Revenue, Dues, Active Garage Jobs)
   - 7 Categories breakdown & 6-Month Income Graph
   - Recent service logs & Top Mechanics leaderboard.
6. **PWA Mobile-First Usability**:
   - Touch targets (min 48px), high contrast UI.
   - Caching for offline garage environments.
