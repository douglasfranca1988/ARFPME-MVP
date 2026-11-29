import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/authStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const { accessToken } = useAuthStore.getState();
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { refreshToken } = useAuthStore.getState();
        if (!refreshToken) throw new Error('No refresh token');

        const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = response.data;

        useAuthStore.getState().setTokens(accessToken, newRefreshToken);
        
        processQueue(null, accessToken);
        
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        useAuthStore.getState().logout();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// Helper functions
export const apiHelpers = {
  // Associates
  associates: {
    list: (params?: Record<string, unknown>) => api.get('/associates', { params }),
    get: (id: string) => api.get(`/associates/${id}`),
    create: (data: unknown) => api.post('/associates', data),
    update: (id: string, data: unknown) => api.put(`/associates/${id}`, data),
    delete: (id: string) => api.delete(`/associates/${id}`),
    updateStatus: (id: string, data: unknown) => api.put(`/associates/${id}/status`, data),
    updateDescontoFolha: (id: string, data: unknown) => api.put(`/associates/${id}/desconto-folha`, data),
    uploadFoto: (id: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return api.post(`/associates/${id}/foto`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    uploadTermo: (id: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return api.post(`/associates/${id}/termo-autorizacao`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    getDependentes: (socioId: string) => api.get(`/associates/${socioId}/dependents`),
    getCobrancas: (socioId: string, params?: Record<string, unknown>) => 
      api.get(`/associates/${socioId}/cobrancas`, { params }),
    getDashboard: () => api.get('/associates/dashboard'),
  },

  // Dependents
  dependents: {
    list: (socioId: string, params?: Record<string, unknown>) => 
      api.get(`/associates/${socioId}/dependents`, { params }),
    get: (id: string) => api.get(`/associates/dependents/${id}`),
    create: (socioId: string, data: unknown) => api.post(`/associates/${socioId}/dependents`, data),
    update: (id: string, data: unknown) => api.put(`/associates/dependents/${id}`, data),
    updateStatus: (id: string, data: unknown) => api.put(`/associates/dependents/${id}/status`, data),
    delete: (id: string) => api.delete(`/associates/dependents/${id}`),
    uploadFoto: (id: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return api.post(`/associates/dependents/${id}/foto`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    checkAgeLimits: (socioId: string) => api.get(`/associates/${socioId}/dependents/age-limits`),
  },

  // Plans
  plans: {
    list: (params?: Record<string, unknown>) => api.get('/plans', { params }),
    get: (id: string) => api.get(`/plans/${id}`),
    create: (data: unknown) => api.post('/plans', data),
    update: (id: string, data: unknown) => api.put(`/plans/${id}`, data),
    delete: (id: string) => api.delete(`/plans/${id}`),
    createDependentRule: (planoId: string, data: unknown) => api.post(`/plans/${planoId}/dependent-rules`, data),
    updateDependentRule: (ruleId: string, data: unknown) => api.put(`/plans/dependent-rules/${ruleId}`, data),
    deleteDependentRule: (ruleId: string) => api.delete(`/plans/dependent-rules/${ruleId}`),
    getConfig: (planoId: string) => api.get(`/plans/${planoId}/config`),
    updateConfig: (planoId: string, data: unknown) => api.put(`/plans/${planoId}/config`, data),
  },

  // Billings
  billings: {
    list: (params?: Record<string, unknown>) => api.get('/billings', { params }),
    get: (id: string) => api.get(`/billings/${id}`),
    generateMonthly: (data: unknown) => api.post('/billings/generate', data),
    generateManual: (data: unknown) => api.post('/billings/generate-manual', data),
    update: (id: string, data: unknown) => api.put(`/billings/${id}`, data),
    emit: (id: string) => api.post(`/billings/${id}/emitir`),
    cancel: (id: string, motivo: string) => api.post(`/billings/${id}/cancelar`, { motivo }),
    secondVia: (id: string) => api.post(`/billings/${id}/segunda-via`),
    getPdf: (id: string) => api.get(`/billings/${id}/pdf`, { responseType: 'blob' }),
  },

  // Payments
  payments: {
    list: (params?: Record<string, unknown>) => api.get('/payments', { params }),
    get: (id: string) => api.get(`/payments/${id}`),
    create: (data: unknown) => api.post('/payments', data),
    update: (id: string, data: unknown) => api.put(`/payments/${id}`, data),
    confirm: (id: string) => api.post(`/payments/${id}/confirmar`),
    cancel: (id: string, motivo: string) => api.post(`/payments/${id}/estornar`, { motivo }),
    uploadComprovante: (id: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return api.post(`/payments/${id}/comprovante`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
  },

  // Reports
  reports: {
    sociosFormaCobranca: (params?: Record<string, unknown>) => 
      api.get('/reports/socios-forma-cobranca', { params }),
    repasseFolha: (params?: Record<string, unknown>) => 
      api.get('/reports/repasse-folha', { params }),
    inadimplencia: (params?: Record<string, unknown>) => 
      api.get('/reports/inadimplencia', { params }),
    recebimentos: (params?: Record<string, unknown>) => 
      api.get('/reports/recebimentos', { params }),
    sociosDependentes: (params?: Record<string, unknown>) => 
      api.get('/reports/socios-dependentes', { params }),
    dashboard: (params?: Record<string, unknown>) => 
      api.get('/reports/dashboard', { params }),
    export: (type: string, format: 'pdf' | 'excel' | 'csv', params?: Record<string, unknown>) => 
      api.get(`/reports/${type}/export`, { params: { ...params, format }, responseType: 'blob' }),
  },

  // Users
  users: {
    list: (params?: Record<string, unknown>) => api.get('/users', { params }),
    get: (id: string) => api.get(`/users/${id}`),
    create: (data: unknown) => api.post('/users', data),
    update: (id: string, data: unknown) => api.put(`/users/${id}`, data),
    delete: (id: string) => api.delete(`/users/${id}`),
    assignProfile: (userId: string, perfilId: string) => api.post(`/users/${userId}/profiles`, { perfilId }),
    removeProfile: (userId: string, perfilId: string) => api.delete(`/users/${userId}/profiles/${perfilId}`),
  },

  // Auth
  auth: {
    login: (email: string, password: string, twoFactorCode?: string) => 
      api.post('/auth/login', { email, password, twoFactorCode }),
    register: (data: unknown) => api.post('/auth/register', data),
    refresh: (refreshToken: string) => api.post('/auth/refresh', { refreshToken }),
    logout: () => api.post('/auth/logout'),
    changePassword: (currentPassword: string, newPassword: string) => 
      api.post('/auth/change-password', { currentPassword, newPassword }),
    forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
    resetPassword: (token: string, newPassword: string) => 
      api.post('/auth/reset-password', { token, newPassword }),
    setup2FA: () => api.get('/auth/2fa/setup'),
    verify2FA: (token: string) => api.post('/auth/2fa/verify', { token }),
    disable2FA: (token: string) => api.post('/auth/2fa/disable', { token }),
    me: () => api.get('/auth/me'),
  },

  // Configuration
  configuration: {
    list: () => api.get('/config'),
    get: (key: string) => api.get(`/config/${key}`),
    update: (key: string, value: unknown) => api.put(`/config/${key}`, { value }),
  },

  // Audit
  audit: {
    list: (params?: Record<string, unknown>) => api.get('/audit', { params }),
    get: (id: string) => api.get(`/audit/${id}`),
  },

  // LGPD
  lgpd: {
    getConsentimentos: (socioId: string) => api.get(`/lgpd/consentimentos/${socioId}`),
    createConsentimento: (data: unknown) => api.post('/lgpd/consentimentos', data),
    createSolicitacao: (data: unknown) => api.post('/lgpd/solicitacoes', data),
    listSolicitacoes: (params?: Record<string, unknown>) => api.get('/lgpd/solicitacoes', { params }),
    getSolicitacao: (id: string) => api.get(`/lgpd/solicitacoes/${id}`),
    processarSolicitacao: (id: string, data: unknown) => api.put(`/lgpd/solicitacoes/${id}/processar`, data),
    exportData: (socioId: string) => api.get(`/lgpd/export/${socioId}`, { responseType: 'blob' }),
    anonymize: (socioId: string) => api.post(`/lgpd/anonymize/${socioId}`),
  },
};

export default api;