import { clearLocalUser, getAuthToken, LocalUser } from '@/lib/auth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';
const LOCAL_BACKEND_PORT = '5001';

let activeApiBaseUrl: string | null = null;

const unique = <T>(items: T[]) => Array.from(new Set(items));

const isAbsoluteUrl = (url: string) => url.startsWith('http://') || url.startsWith('https://');

const buildApiBaseCandidates = () => {
  const configured = API_BASE_URL;

  // In production, VITE_API_BASE_URL is a full URL (e.g., https://backend.onrender.com/api)
  // No need for localhost fallbacks
  if (isAbsoluteUrl(configured) && typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return [configured];
  }

  // Local development: try multiple candidates
  const candidates = [configured];

  candidates.push(configured.replace('://localhost', '://127.0.0.1'));
  candidates.push(configured.replace('://127.0.0.1', '://localhost'));

  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host) {
      candidates.push(`http://${host}:${LOCAL_BACKEND_PORT}/api`);
      if (host === 'localhost') candidates.push(`http://127.0.0.1:${LOCAL_BACKEND_PORT}/api`);
      if (host === '127.0.0.1') candidates.push(`http://localhost:${LOCAL_BACKEND_PORT}/api`);
    }
  }

  return unique(candidates.filter(Boolean));
};

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
};

const normalizeMongoIds = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(normalizeMongoIds);
  }

  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const normalized: Record<string, unknown> = {};

    for (const [key, nestedValue] of Object.entries(obj)) {
      if (key === '_id') {
        normalized.id = nestedValue;
      } else {
        normalized[key] = normalizeMongoIds(nestedValue);
      }
    }

    return normalized;
  }

  return value;
};

const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const { method = 'GET', body, auth = true } = options;
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = getAuthToken();
    if (!token) {
      clearLocalUser();
      throw new Error('Session expired. Please sign in again.');
    }

    headers.Authorization = `Bearer ${token}`;
  }

  const baseCandidates = activeApiBaseUrl
    ? unique([activeApiBaseUrl, ...buildApiBaseCandidates()])
    : buildApiBaseCandidates();

  let response: Response | null = null;
  let lastNetworkError: unknown = null;

  for (const baseUrl of baseCandidates) {
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        cache: method === 'GET' ? 'no-store' : 'default',
      });
      activeApiBaseUrl = baseUrl;
      break;
    } catch (error) {
      lastNetworkError = error;
    }
  }

  if (!response) {
    const details =
      lastNetworkError instanceof Error ? lastNetworkError.message : 'Network error';
    throw new Error(
      `Cannot reach backend (${baseCandidates.join(' or ')}). Make sure backend is running and API URL is correct. ${details}`
    );
  }

  const rawPayload = await response.text().catch(() => '');
  let payload: Record<string, unknown> = {};
  if (rawPayload) {
    try {
      payload = JSON.parse(rawPayload) as Record<string, unknown>;
    } catch {
      payload = { message: rawPayload };
    }
  }

  if (!response.ok) {
    if (auth && response.status === 401) {
      clearLocalUser();
      throw new Error('Session expired. Please sign in again.');
    }

    const message =
      (typeof payload.message === 'string' && payload.message) ||
      `Request failed (${response.status} ${response.statusText})`;
    throw new Error(message);
  }

  return normalizeMongoIds(payload) as T;
};

type AuthResponse = { token: string; user: LocalUser };
type SignupResponse = { requiresEmailVerification: boolean; message: string };

export const authApi = {
  signup: (body: {
    name: string;
    email: string;
    password: string;
    university: LocalUser['university'];
    role: LocalUser['role'];
  }) => request<SignupResponse>('/auth/signup', { method: 'POST', body, auth: false }),

  login: (body: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body, auth: false }),

  verifyEmail: (token: string) =>
    request<AuthResponse & { message: string }>('/auth/verify-email', {
      method: 'POST',
      body: { token },
      auth: false,
    }),

  resendVerification: (email: string) =>
    request<{ message: string }>('/auth/resend-verification', {
      method: 'POST',
      body: { email },
      auth: false,
    }),

  me: () => request<{ user: LocalUser }>('/auth/me'),

  updateProfile: (body: { name?: string; department?: string }) =>
    request<{ message: string; user: LocalUser }>('/auth/update-profile', {
      method: 'PUT',
      body,
    }),
};

export type ApiFoodItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  mealType: 'breakfast' | 'lunch' | 'evening';
  availability: 'enough' | 'limited' | 'sold-out';
  stockQuantity: number;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
};

export const foodApi = {
  list: (params?: { mealType?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.mealType) query.set('mealType', params.mealType);
    if (params?.search) query.set('search', params.search);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return request<{ items: ApiFoodItem[] }>(`/foods${suffix}`, { auth: false });
  },

  create: (body: Partial<ApiFoodItem>) =>
    request<{ item: ApiFoodItem }>('/foods', { method: 'POST', body }),

  update: (foodId: string, body: Partial<ApiFoodItem>) =>
    request<{ item: ApiFoodItem }>(`/foods/${foodId}`, { method: 'PUT', body }).catch(() =>
      request<{ item: ApiFoodItem }>(`/foods/${foodId}`, { method: 'PATCH', body })
    ),

  updateAvailability: (foodId: string, availability: ApiFoodItem['availability']) =>
    request<{ item: ApiFoodItem }>(`/foods/${foodId}/availability`, {
      method: 'PATCH',
      body: { availability },
    }),

  remove: (foodId: string) => request<{ message: string }>(`/foods/${foodId}`, { method: 'DELETE' }),
};

export type ApiOrder = {
  id: string;
  user?: {
    id: string;
    name: string;
    email: string;
    university: string;
    role: string;
  };
  items: {
    food?: string;
    foodName: string;
    quantity: number;
    price: number;
  }[];
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  paymentStatus: 'pending' | 'paid';
  paymentMethod: 'bkash' | 'nagad' | 'cash';
  pickupLocation: string;
  pickupTime?: string;
  expiresAt?: string;
  stockReleased?: boolean;
  university: string;
  createdAt: string;
  updatedAt: string;
};

export const orderApi = {
  create: (body: {
    items: { foodId: string; quantity: number }[];
    pickupLocation?: string;
    pickupTime?: string;
    paymentMethod?: string;
    paymentStatus?: string;
    status?: string;
  }) => request<{ order: ApiOrder }>('/orders', { method: 'POST', body }),

  listMine: () => request<{ orders: ApiOrder[] }>('/orders/my'),

  listAdmin: (params?: { status?: string; paymentStatus?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.paymentStatus) query.set('paymentStatus', params.paymentStatus);
    if (params?.search) query.set('search', params.search);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return request<{ orders: ApiOrder[] }>(`/orders${suffix}`);
  },

  update: (orderId: string, body: Partial<Pick<ApiOrder, 'status' | 'paymentStatus' | 'paymentMethod'>>) =>
    request<{ order: ApiOrder }>(`/orders/${orderId}`, { method: 'PATCH', body }),

  pay: (orderId: string, body?: { paymentMethod?: ApiOrder['paymentMethod'] }) =>
    request<{ order: ApiOrder; message?: string }>(`/orders/${orderId}/pay`, {
      method: 'POST',
      body,
    }),

  cancelMine: (orderId: string) =>
    request<{ order: ApiOrder; message?: string }>(`/orders/${orderId}/cancel`, {
      method: 'POST',
    }),

  cleanupMineOld: (olderThanDays = 180) =>
    request<{ message: string; deletedCount: number; olderThanDays: number }>(
      `/orders/my/cleanup-old?olderThanDays=${olderThanDays}`,
      { method: 'DELETE' }
    ),

  remove: (orderId: string) => request<{ message: string }>(`/orders/${orderId}`, { method: 'DELETE' }),

  // Admin: delete a specific order by id
  adminDelete: (orderId: string) =>
    request<{ message: string }>(`/orders/${orderId}`, { method: 'DELETE' }),

  // User: delete one of their own orders
  deleteMine: (orderId: string) =>
    request<{ message: string }>(`/orders/${orderId}`, { method: 'DELETE' }),
};

export type ApiEventOrder = {
  id: string;
  user?: {
    id: string;
    name: string;
    email: string;
    university: string;
    role: string;
  };
  eventName: string;
  eventDate: string;
  venue: string;
  totalAmount: number;
  totalQuantity: number;
  status: 'pending' | 'confirmed' | 'rejected' | 'completed' | 'cancelled';
  notes?: string;
  paymentStatus: 'pending' | 'paid';
  university: string;
  items?: {
    itemId: string;
    name: string;
    quantity: number;
    price: number;
  }[];
  createdAt: string;
  updatedAt: string;
};

export const eventOrderApi = {
  create: (body: {
    eventName: string;
    eventDate: string;
    venue: string;
    totalQuantity: number;
    totalAmount: number;
    notes?: string;
    university: string;
    items?: {
      itemId: string;
      name: string;
      quantity: number;
      price: number;
    }[];
  }) => request<{ eventOrder: ApiEventOrder }>('/event-orders', { method: 'POST', body }),

  listMine: () => request<{ eventOrders: ApiEventOrder[] }>('/event-orders/my'),
  listAdmin: (params?: { status?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return request<{ eventOrders: ApiEventOrder[] }>(`/event-orders${suffix}`);
  },

  update: (id: string, body: Partial<Pick<ApiEventOrder, 'status' | 'notes' | 'paymentStatus'>>) =>
    request<{ eventOrder: ApiEventOrder }>(`/event-orders/${id}`, { method: 'PATCH', body }),

  cancelMine: (id: string) =>
    request<{ eventOrder: ApiEventOrder; message?: string }>(`/event-orders/${id}/cancel`, {
      method: 'POST',
    }),

  cleanupMineOld: (olderThanDays = 180) =>
    request<{ message: string; deletedCount: number; olderThanDays: number }>(
      `/event-orders/my/cleanup-old?olderThanDays=${olderThanDays}`,
      { method: 'DELETE' }
    ),

  // Admin: delete a specific event order by id
  adminDelete: (id: string) =>
    request<{ message: string }>(`/event-orders/${id}`, { method: 'DELETE' }),

  // User: delete one of their own event orders
  deleteMine: (id: string) =>
    request<{ message: string }>(`/event-orders/${id}`, { method: 'DELETE' }),
};

export type ApiGalleryImage = {
  id: string;
  caption: string;
  url: string;
  category: string;
  campus: 'BUET' | 'CUET' | 'KUET' | 'RUET';
  date: string;
  photographer?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
};

export const galleryApi = {
  list: (params?: { campus?: string; category?: string }) => {
    const query = new URLSearchParams();
    if (params?.campus) query.set('campus', params.campus);
    if (params?.category && params.category !== 'all') query.set('category', params.category);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return request<{ images: ApiGalleryImage[] }>(`/gallery${suffix}`, { auth: false });
  },

  create: (body: {
    caption: string;
    url: string;
    category: string;
    campus: string;
    date?: string;
    photographer?: string;
    tags?: string[];
  }) => request<{ image: ApiGalleryImage }>('/gallery', { method: 'POST', body }),

  update: (
    id: string,
    body: {
      caption?: string;
      category?: string;
      campus?: string;
      date?: string;
      photographer?: string;
      tags?: string[];
    }
  ) =>
    request<{ image: ApiGalleryImage }>(`/gallery/${id}`, { method: 'PATCH', body }).catch(() =>
      request<{ image: ApiGalleryImage }>(`/gallery/${id}`, { method: 'PUT', body })
    ),

  remove: (id: string) => request<{ message: string }>(`/gallery/${id}`, { method: 'DELETE' }),
};

export const adminApi = {
  dashboard: () =>
    request<{
      stats: {
        totalOrdersToday: number;
        pendingOrders: number;
        completedOrders: number;
        totalRevenue: number;
        eventBookingRequests: number;
        facultyReservationRequests?: number;
      };
      recentOrders: ApiOrder[];
      recentEventOrders: ApiEventOrder[];
      recentFacultyReservations?: ApiFacultyReservation[];
    }>('/admin/dashboard'),

  listFacultyReservations: (params?: { status?: string; university?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.university) query.set('university', params.university);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return request<{ reservations: ApiFacultyReservation[] }>(`/admin/faculty-reservations${suffix}`);
  },

  updateFacultyReservation: (
    id: string,
    body: { status?: 'reserved' | 'checked-in' | 'completed' | 'cancelled'; notes?: string }
  ) =>
    request<{ reservation: ApiFacultyReservation; message: string }>(`/admin/faculty-reservations/${id}`, {
      method: 'PATCH',
      body,
    }),

  cleanupOldRecords: (body?: {
    olderThanDays?: number;
    targets?: Array<'orders' | 'payments' | 'bookings' | 'bulkOrders' | 'reservations'>;
  }) =>
    request<{
      message: string;
      deletedCount: number;
      deleted: Record<string, number>;
      olderThanDays: number;
      targets: string[];
    }>('/admin/cleanup-old', {
      method: 'DELETE',
      body,
    }),

  // Admin: delete a specific faculty reservation
  deleteFacultyReservation: (id: string) =>
    request<{ message: string }>(`/admin/faculty-reservations/${id}`, { method: 'DELETE' }),
};

// ===== FACULTY API =====
export type ApiFacultyProfile = {
  id: string;
  name: string;
  email: string;
  role: string;
  isFacultyVerified: boolean;
  facultyVerifiedAt?: string;
  department?: string;
  university: string;
  preferredDiningZone: 'quiet' | 'general' | 'collaborative';
  notificationPreferences: {
    mealReady: boolean;
    crowdAlerts: boolean;
    specialMenu: boolean;
    preorderReminder: boolean;
  };
};

export type ApiFacultyReservation = {
  id: string;
  user?:
    | string
    | {
        id: string;
        name: string;
        email: string;
        university: string;
        role: string;
        department?: string;
      };
  diningZone: 'quiet' | 'general' | 'collaborative';
  reservedDate: string;
  timeSlot: { start: string; end: string };
  seatsReserved: number;
  status: 'reserved' | 'checked-in' | 'completed' | 'cancelled';
  collaborativeTableOpen: boolean;
  allowedStudents: string[];
  joinRequests: Array<{
    student: string;
    status: 'pending' | 'approved' | 'rejected';
    requestedAt: string;
  }>;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

export type ApiFacultyFeedback = {
  id: string;
  user?: string;
  feedbackType: 'suggestion' | 'complaint' | 'praise' | 'bug-report';
  category: 'food-quality' | 'cleanliness' | 'service' | 'pricing' | 'menu' | 'facility' | 'other';
  subject: string;
  description: string;
  isAnonymous: boolean;
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  adminResponse?: {
    respondedBy?: string;
    response?: string;
    respondedAt?: string;
  };
  createdAt: string;
  updatedAt: string;
};

export type ApiFacultyBilling = {
  month: string;
  orderCount: number;
  totalAmount: number;
  discountPercentage: number;
  discountAmount: number;
  netAmount: number;
  orders: Partial<ApiOrder>[];
};

export const facultyApi = {
  // Profile & Preferences
  getProfile: () => request<{ user: ApiFacultyProfile }>('/faculty/me'),

  updatePreferences: (body: {
    preferredDiningZone?: 'quiet' | 'general' | 'collaborative';
    preorderEnabled?: boolean;
    feedbackPreference?: 'named' | 'anonymous';
  }) => request<{ message: string; user: Partial<ApiFacultyProfile> }>('/faculty/preferences', {
    method: 'PUT',
    body,
  }),

  updateProfile: (body: { name?: string; department?: string }) =>
    request<{ message: string; user: Partial<ApiFacultyProfile> }>('/faculty/me', {
      method: 'PUT',
      body,
    }),

  // Table Reservations
  createReservation: (body: {
    diningZone: 'quiet' | 'general' | 'collaborative';
    reservedDate: string;
    timeSlot: { start: string; end: string };
    seatsReserved?: number;
    notes?: string;
    collaborativeTableOpen?: boolean;
  }) => request<{ message: string; reservation: ApiFacultyReservation }>('/faculty/reservations', {
    method: 'POST',
    body,
  }),

  getReservations: () =>
    request<{ reservations: ApiFacultyReservation[] }>('/faculty/reservations'),

  cancelReservation: (reservationId: string) =>
    request<{ message: string; reservation: ApiFacultyReservation }>(
      `/faculty/reservations/${reservationId}`,
      { method: 'DELETE' }
    ),

  openForCollaboration: (reservationId: string) =>
    request<{ message: string; reservation: ApiFacultyReservation }>(
      `/faculty/reservations/${reservationId}/open-for-collaboration`,
      { method: 'POST' }
    ),

  // Collaborative Table Join Requests
  joinCollaborativeTable: (reservationId: string) =>
    request<{ message: string; reservation: ApiFacultyReservation }>(
      `/faculty/reservations/${reservationId}/join-request`,
      { method: 'POST' }
    ),

  approveJoinRequest: (reservationId: string, studentId: string) =>
    request<{ message: string; reservation: ApiFacultyReservation }>(
      `/faculty/reservations/${reservationId}/join-request/${studentId}`,
      { method: 'PUT', body: { status: 'approved' } }
    ),

  rejectJoinRequest: (reservationId: string, studentId: string) =>
    request<{ message: string; reservation: ApiFacultyReservation }>(
      `/faculty/reservations/${reservationId}/join-request/${studentId}`,
      { method: 'PUT', body: { status: 'rejected' } }
    ),

  // Feedback
  submitFeedback: (body: {
    feedbackType: 'suggestion' | 'complaint' | 'praise' | 'bug-report';
    category: 'food-quality' | 'cleanliness' | 'service' | 'pricing' | 'menu' | 'facility' | 'other';
    subject: string;
    description: string;
    isAnonymous?: boolean;
  }) => request<{ message: string; feedback: ApiFacultyFeedback }>('/faculty/feedback', {
    method: 'POST',
    body,
  }),

  getFeedbackHistory: () =>
    request<{ feedback: ApiFacultyFeedback[] }>('/faculty/feedback'),

  // Billing & Expense Tracking
  getCurrentMonthBilling: () =>
    request<ApiFacultyBilling>('/faculty/billing/current-month'),

  getBillingHistory: () =>
    request<{ billingRecords: ApiFacultyBilling[] }>('/faculty/billing/history'),

  // Respect-Based Controls
  blockUser: (userId: string) =>
    request<{ message: string; blockListCount: number }>(`/faculty/block-user/${userId}`, {
      method: 'POST',
    }),

  unblockUser: (userId: string) =>
    request<{ message: string; blockListCount: number }>(`/faculty/unblock-user/${userId}`, {
      method: 'POST',
    }),

  getBlockedUsers: () =>
    request<{ blockedUsers: { id: string; name: string; email: string }[] }>('/faculty/blocked-users'),

  reportUser: (userId: string, reason: string) =>
    request<{ message: string; reportedCount: number }>(`/faculty/report-user/${userId}`, {
      method: 'POST',
      body: { reason },
    }),
};

// ===== BULK ORDER API =====
export type ApiBulkOrder = {
  id: string;
  user?: {
    id: string;
    name: string;
    email: string;
    university: string;
    role: string;
  };
  meetingTitle: string;
  meetingDate: string;
  meetingTime: string;
  location: 'department' | 'tsc';
  attendees?: number;
  items?: {
    id: string;
    name: string;
    quantity: number;
    price: number;
  }[];
  totalAmount: number;
  mealSubtotal: number;
  quietZoneBooking: boolean;
  quietZoneCost: number;
  notes?: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'completed' | 'cancelled';
  paymentStatus: 'pending' | 'paid';
  paymentMethod: 'bkash' | 'nagad' | 'cash' | 'card';
  university: string;
  createdAt: string;
  updatedAt: string;
};

export const bulkOrderApi = {
  create: (body: {
    meetingTitle: string;
    meetingDate: string;
    meetingTime: string;
    location: 'department' | 'tsc';
    attendees?: number;
    items?: {
      id: string;
      name: string;
      quantity: number;
      price: number;
    }[];
    totalAmount: number;
    mealSubtotal: number;
    quietZoneBooking?: boolean;
    quietZoneCost?: number;
    notes?: string;
    university?: string;
  }) => request<{ bulkOrder: ApiBulkOrder }>('/bulk-orders', { method: 'POST', body }),

  listMine: () => request<{ bulkOrders: ApiBulkOrder[] }>('/bulk-orders/my'),

  listAdmin: (params?: { status?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return request<{ bulkOrders: ApiBulkOrder[] }>(`/bulk-orders${suffix}`);
  },

  update: (id: string, body: Partial<Pick<ApiBulkOrder, 'status' | 'paymentStatus' | 'notes'>>) =>
    request<{ bulkOrder: ApiBulkOrder }>(`/bulk-orders/${id}`, { method: 'PATCH', body }),

  pay: (id: string, body?: { paymentMethod?: ApiBulkOrder['paymentMethod'] }) =>
    request<{ bulkOrder: ApiBulkOrder; message?: string }>(`/bulk-orders/${id}/pay`, {
      method: 'POST',
      body,
    }),

  cancelMine: (id: string) =>
    request<{ bulkOrder: ApiBulkOrder; message?: string }>(`/bulk-orders/${id}/cancel`, {
      method: 'POST',
    }),

  cleanupMineOld: (olderThanDays = 180) =>
    request<{ message: string; deletedCount: number; olderThanDays: number }>(
      `/bulk-orders/my/cleanup-old?olderThanDays=${olderThanDays}`,
      { method: 'DELETE' }
    ),

  // User: delete one of their own bulk orders
  deleteMine: (id: string) =>
    request<{ message: string }>(`/bulk-orders/${id}`, { method: 'DELETE' }),
};

export type BkashOrderType = 'regular' | 'bulk' | 'event';

export const bkashApi = {
  createPayment: (body: { orderType: BkashOrderType; orderId: string; payerReference?: string }) =>
    request<{ paymentID: string; bkashURL: string; message?: string }>('/payments/bkash/create', {
      method: 'POST',
      body,
    }),

  queryPayment: (paymentId: string) =>
    request<{ payment: Record<string, unknown> }>(`/payments/bkash/query/${paymentId}`),
};

export const paymentApi = {
  createSslCommerzPayment: async (body: {
    orderType: BkashOrderType;
    orderId: string;
    payerReference?: string;
  }) => {
    try {
      return await request<{
        paymentID: string;
        bkashURL?: string;
        gatewayPageURL?: string;
        GatewayPageURL?: string;
        message?: string;
      }>('/payments/sslcommerz/create', {
        method: 'POST',
        body,
      });
    } catch {
      return request<{
        paymentID: string;
        bkashURL?: string;
        gatewayPageURL?: string;
        GatewayPageURL?: string;
        message?: string;
      }>('/payments/bkash/create', {
        method: 'POST',
        body,
      });
    }
  },
};
