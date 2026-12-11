import {
  User, StaffUserPayload, Mechanic, Vehicle, ServiceRecord, DashboardData, MechanicTask,
  ServiceStatusType, PaginatedResponse
} from './types';

function resolveApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      // Unified single-project Vercel deployment: same domain `/api`
      return '/api';
    }
  }
  return 'http://localhost:8000/api';
}

const API_BASE = resolveApiBase();

const TOKEN_KEY = 'garage_access_token';
const REFRESH_KEY = 'garage_refresh_token';
const USER_KEY = 'garage_user_profile';
const OFFLINE_VEHICLES_KEY = 'garage_cached_vehicles';

export const authStorage = {
  getToken: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  },
  setTokens: (access: string, refresh?: string) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(TOKEN_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  getUser: (): User | null => {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },
  setUser: (user: User) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear: () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  }
};

async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const token = authStorage.getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errorMsg = `API Error ${res.status}`;
    try {
      const errorJson = await res.json();
      errorMsg = errorJson.detail || errorJson.error || JSON.stringify(errorJson);
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  return res.json();
}

export const api = {
  // Authentication
  async login(username: string, password: string): Promise<{ access: string; refresh: string; user: User }> {
    const data = await apiFetch<{ access: string; refresh: string; user: User }>('/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    authStorage.setTokens(data.access, data.refresh);
    authStorage.setUser(data.user);
    return data;
  },

  async getMe(): Promise<User> {
    const user = await apiFetch<User>('/auth/me/');
    authStorage.setUser(user);
    return user;
  },

  logout() {
    authStorage.clear();
  },

  // Dashboard Analytics
  async getDashboard(): Promise<DashboardData> {
    return apiFetch<DashboardData>('/dashboard/analytics/');
  },

  // Vehicle APIs (Optimized for 50,000+ records)
  async searchVehicles(query: string, signal?: AbortSignal): Promise<Vehicle[]> {
    try {
      const results = await apiFetch<Vehicle[]>(`/vehicles/search/?q=${encodeURIComponent(query)}`, { signal });
      if (typeof window !== 'undefined' && results.length > 0) {
        const cachedRaw = localStorage.getItem(OFFLINE_VEHICLES_KEY);
        const cached: Vehicle[] = cachedRaw ? JSON.parse(cachedRaw) : [];
        const combined = [...results, ...cached.filter(c => !results.some(r => r.id === c.id))].slice(0, 100);
        localStorage.setItem(OFFLINE_VEHICLES_KEY, JSON.stringify(combined));
      }
      return results;
    } catch (err) {
      if (signal?.aborted) throw err;
      if (typeof window !== 'undefined') {
        const cachedRaw = localStorage.getItem(OFFLINE_VEHICLES_KEY);
        if (cachedRaw) {
          const cached: Vehicle[] = JSON.parse(cachedRaw);
          const q = query.toUpperCase();
          return cached.filter(v => v.car_number.includes(q) || v.owner_phone.includes(query) || v.owner_name.toLowerCase().includes(query.toLowerCase()));
        }
      }
      throw err;
    }
  },

  async getVehicles(params?: {
    page?: number;
    page_size?: number;
    search?: string;
    due_only?: boolean;
    ordering?: string;
  }): Promise<PaginatedResponse<Vehicle>> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', String(params.page));
    if (params?.page_size) searchParams.append('page_size', String(params.page_size));
    if (params?.search) searchParams.append('search', params.search);
    if (params?.due_only) searchParams.append('due_only', '1');
    if (params?.ordering) searchParams.append('ordering', params.ordering);
    const qs = searchParams.toString();
    return apiFetch<PaginatedResponse<Vehicle>>(`/vehicles/${qs ? `?${qs}` : ''}`);
  },

  async createVehicle(payload: { car_number: string; owner_name: string; owner_phone: string; vehicle_model?: string; notes?: string }): Promise<Vehicle> {
    return apiFetch<Vehicle>('/vehicles/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getVehicleTimeline(vehicleId: number): Promise<{ vehicle: Vehicle; timeline: ServiceRecord[] }> {
    return apiFetch<{ vehicle: Vehicle; timeline: ServiceRecord[] }>(`/vehicles/${vehicleId}/timeline/`);
  },

  // Service Record (Job Card) APIs with Full Pagination & Filtering
  async getServices(params?: {
    page?: number;
    page_size?: number;
    status?: string;
    payment_status?: string;
    category?: string;
    search?: string;
    vehicle_id?: number;
    ordering?: string;
    date?: string;
  }): Promise<PaginatedResponse<ServiceRecord>> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', String(params.page));
    if (params?.page_size) searchParams.append('page_size', String(params.page_size));
    if (params?.status && params.status !== 'ALL') searchParams.append('status', params.status);
    if (params?.payment_status && params.payment_status !== 'ALL') searchParams.append('payment_status', params.payment_status);
    if (params?.category && params.category !== 'ALL') searchParams.append('category', params.category);
    if (params?.search) searchParams.append('search', params.search);
    if (params?.vehicle_id) searchParams.append('vehicle_id', String(params.vehicle_id));
    if (params?.ordering) searchParams.append('ordering', params.ordering);
    if (params?.date) searchParams.append('date', params.date);
    
    const qs = searchParams.toString();
    return apiFetch<PaginatedResponse<ServiceRecord>>(`/services/${qs ? `?${qs}` : ''}`);
  },

  async getServiceDetail(id: number): Promise<ServiceRecord> {
    return apiFetch<ServiceRecord>(`/services/${id}/`);
  },

  async createServiceRecord(payload: {
    vehicle: number;
    service_date?: string;
    status: ServiceStatusType;
    discount?: number;
    paid_amount?: number;
    payment_method?: string;
    notes?: string;
    items: Array<{
      category: string;
      work_description: string;
      mechanic?: number | null;
      parts_cost: number;
      service_charge: number;
    }>;
  }): Promise<ServiceRecord> {
    return apiFetch<ServiceRecord>('/services/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateServiceStatus(id: number, status: ServiceStatusType): Promise<ServiceRecord> {
    return apiFetch<ServiceRecord>(`/services/${id}/update_status/`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  },

  async recordPayment(id: number, amount: number, paymentMethod: string): Promise<ServiceRecord> {
    return apiFetch<ServiceRecord>(`/services/${id}/record_payment/`, {
      method: 'POST',
      body: JSON.stringify({ amount, payment_method: paymentMethod }),
    });
  },

  // Mechanic APIs
  async getMechanics(): Promise<Mechanic[]> {
    const res = await apiFetch<any>('/mechanics/');
    return Array.isArray(res) ? res : res.results || [];
  },

  async getMechanicTasks(mechanicId: number): Promise<MechanicTask[]> {
    return apiFetch<MechanicTask[]>(`/mechanics/${mechanicId}/tasks/`);
  },

  async toggleTaskCompleted(itemId: number): Promise<void> {
    await apiFetch(`/service-items/${itemId}/toggle_complete/`, {
      method: 'POST',
    });
  },

  // Super Admin Staff & Role Management APIs
  async getStaffUsers(params?: { role?: string; search?: string }): Promise<User[]> {
    const sp = new URLSearchParams();
    if (params?.role && params.role !== 'ALL') sp.append('role', params.role);
    if (params?.search) sp.append('search', params.search);
    const qs = sp.toString();
    return apiFetch<User[]>(`/staff/${qs ? `?${qs}` : ''}`);
  },

  async createStaffUser(payload: StaffUserPayload): Promise<User> {
    return apiFetch<User>('/staff/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateStaffUser(id: number, payload: Partial<StaffUserPayload>): Promise<User> {
    return apiFetch<User>(`/staff/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteStaffUser(id: number): Promise<void> {
    const url = `${API_BASE}/staff/${id}/`;
    const token = authStorage.getToken();
    const res = await fetch(url, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      let msg = `Failed (${res.status})`;
      try {
        const j = await res.json();
        msg = j.detail || msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  }
};
