export type UserRole = 'ADMIN' | 'MANAGER' | 'MECHANIC';

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active?: boolean;
  role: UserRole;
  role_display: string;
  phone: string;
  mechanic_id?: number | null;
  specialty?: string;
  date_joined?: string;
}

export interface StaffUserPayload {
  username: string;
  password?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role: UserRole;
  phone?: string;
  specialty?: string;
  is_active?: boolean;
}

export interface Mechanic {
  id: number;
  name: string;
  phone: string;
  specialty: string;
  is_active: boolean;
  active_jobs_count?: number;
}

export interface Vehicle {
  id: number;
  car_number: string;
  owner_name: string;
  owner_phone: string;
  vehicle_model: string;
  notes: string;
  total_services_count: number;
  last_service_date: string | null;
  total_spent: number;
  total_due: number;
  created_at: string;
}

export type ServiceCategoryType = 
  | 'Wheel'
  | 'Glass'
  | 'Engine'
  | 'Color'
  | 'CNG / LPG'
  | 'Fuel'
  | 'Chassis';

export type ServiceStatusType = 'Received' | 'In Progress' | 'Ready' | 'Delivered' | 'Cancelled';
export type PaymentStatusType = 'Paid' | 'Partial' | 'Due';

export interface ServiceItem {
  id?: number;
  category: ServiceCategoryType;
  work_description: string;
  mechanic: number | null;
  mechanic_name?: string;
  mechanic_phone?: string;
  parts_cost: number;
  service_charge: number;
  item_total?: number;
  is_completed?: boolean;
}

export interface ServiceRecord {
  id: number;
  job_card_no: string;
  vehicle: number;
  car_number: string;
  owner_name: string;
  owner_phone: string;
  vehicle_model: string;
  service_date: string;
  status: ServiceStatusType;
  total_parts_cost: number;
  total_service_charge: number;
  discount: number;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  payment_status: PaymentStatusType;
  payment_method: string;
  items?: ServiceItem[];
  items_count?: number;
  notes: string;
  created_by_username?: string;
  created_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  total_pages: number;
  current_page: number;
  page_size: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface DashboardKPIs {
  cars_serviced_today: number;
  cars_serviced_month: number;
  revenue_today: number;
  revenue_month: number;
  total_due: number;
  active_jobs: number;
}

export interface CategoryAnalytics {
  category: ServiceCategoryType;
  count: number;
  total_amount: number;
}

export interface MonthlyRevenue {
  month: string;
  revenue: number;
  billed: number;
  cars_count: number;
}

export interface RecentServiceLog {
  id: number;
  job_card_no: string;
  car_number: string;
  owner_name: string;
  categories: string[];
  mechanics: string[];
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  status: ServiceStatusType;
  payment_status: PaymentStatusType;
  service_date: string;
}

export interface TopMechanic {
  id: number;
  name: string;
  specialty: string;
  completed_jobs: number;
  total_jobs: number;
}

export interface DashboardData {
  kpis: DashboardKPIs;
  category_analytics: CategoryAnalytics[];
  monthly_revenue: MonthlyRevenue[];
  recent_services: RecentServiceLog[];
  top_mechanics: TopMechanic[];
}

export interface MechanicTask {
  item_id: number;
  category: ServiceCategoryType;
  work_description: string;
  parts_cost: number;
  service_charge: number;
  is_completed: boolean;
  job_card_no: string;
  car_number: string;
  owner_name: string;
  owner_phone: string;
  service_date: string;
  record_status: ServiceStatusType;
}
