import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('krishi_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token expired or invalid
      if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
        localStorage.removeItem('krishi_token');
        localStorage.removeItem('krishi_user');
        window.dispatchEvent(new Event('krishi:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH APIS ====================
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me'),
  updateProfile: (profileData) => api.put('/auth/profile', profileData),
};

// ==================== CROP APIS ====================
export const cropsAPI = {
  getCrops: (params) => api.get('/crops', { params }),
  getFarmerCrops: () => api.get('/crops/my-crops'),
  getCropById: (id) => api.get(`/crops/${id}`),
  createCrop: (data) => api.post('/crops', data),
  updateCrop: (id, data) => api.put(`/crops/${id}`, data),
  deleteCrop: (id) => api.delete(`/crops/${id}`),
};

// ==================== OFFER APIS ====================
export const offersAPI = {
  createOffer: (data) => api.post('/offers', data),
  getFarmerOffers: () => api.get('/offers/farmer'),
  getBuyerOffers: () => api.get('/offers/buyer'),
  acceptOffer: (id) => api.put(`/offers/${id}/accept`),
  rejectOffer: (id, data) => api.put(`/offers/${id}/reject`, data),
  counterOffer: (id, data) => api.put(`/offers/${id}/counter`, data),
};

// ==================== TRANSPORT APIS ====================
export const transportAPI = {
  // Vehicles
  getVehicles: (params) => api.get('/transport/vehicles/available', { params }),
  getMyVehicles: () => api.get('/transport/vehicles/my-fleet'),
  createVehicle: (data) => api.post('/transport/vehicles', data),
  updateVehicle: (id, data) => api.put(`/transport/vehicles/${id}`, data),
  
  // Bookings
  createBooking: (data) => api.post('/transport/bookings', data),
  getFarmerBookings: () => api.get('/transport/bookings/farmer'),
  getTransporterBookings: () => api.get('/transport/bookings/transporter'),
  updateBookingStatus: (id, status) => api.put(`/transport/bookings/${id}/status`, { status }),
  cancelBooking: (id) => api.put(`/transport/bookings/${id}/cancel`),
  getFareQuote: (data) => api.post('/transport/fare-quote', data),

  // Shared Transportation Pooling
  getSharedTrips: (params) => api.get('/transport/shared-trips', { params }),
  getMySharedTrips: () => api.get('/transport/shared-trips/my'),
  matchSharedTrips: () => api.post('/transport/shared-trips/match'),
  getSharedTripDetails: (id) => api.get(`/transport/shared-trips/${id}`),
  joinSharedTrip: (groupId, data) => api.post(`/transport/shared-trips/${groupId}/join`, data),
  updateSharedTripStatus: (id, status) => api.put(`/transport/shared-trips/${id}/status`, { status }),
};

// ==================== MESSAGE APIS ====================
export const messagesAPI = {
  getConversations: () => api.get('/messages/conversations'),
  getContacts: () => api.get('/messages/contacts'),
  getMessages: (conversationId) => api.get(`/messages/conversations/${conversationId}`),
  sendMessage: (conversationId, text) => api.post(`/messages/conversations/${conversationId}`, { text }),
  startConversation: (data) => api.post('/messages/conversations', data),
};

// ==================== SMARTKRISHI AI APIS ====================
export const aiAPI = {
  queryAI: (prompt, context) => api.post('/ai/query', { prompt, ...context }),
  analyzeOffer: (offerId) => api.get(`/ai/analyze-offer/${offerId}`),
  calculateSellVsStore: (params) => api.post('/ai/sell-vs-store', params),
  analyzeCropPrice: (params) => api.post('/ai/crop-price-analysis', params),
};

// ==================== ANALYTICS APIS ====================
export const analyticsAPI = {
  getDashboardStats: () => api.get('/analytics/dashboard'),
  getPublicStats: () => api.get('/analytics/public'),
};

export default api;
