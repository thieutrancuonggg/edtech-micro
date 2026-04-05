import axios, { AxiosInstance } from 'axios';

const createApiClient = (baseURL: string): AxiosInstance => {
  const client = axios.create({
    baseURL,
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' },
  });

  // Request interceptor: attach token
  client.interceptors.request.use((config) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  // Response interceptor: handle 401
  client.interceptors.response.use(
    (res) => res,
    async (error) => {
      if (error.response?.status === 401) {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
          try {
            const res = await axios.post(`${process.env.NEXT_PUBLIC_AUTH_API}/refresh`, {
              refresh_token: refreshToken,
            });
            const { access_token, refresh_token } = res.data.data;
            localStorage.setItem('access_token', access_token);
            localStorage.setItem('refresh_token', refresh_token);
            error.config.headers.Authorization = `Bearer ${access_token}`;
            return client.request(error.config);
          } catch {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            window.location.href = '/login';
          }
        }
      }
      return Promise.reject(error);
    },
  );

  return client;
};

export const authApi = createApiClient(process.env.NEXT_PUBLIC_AUTH_API || 'http://localhost/api/auth');
export const courseApi = createApiClient(process.env.NEXT_PUBLIC_COURSE_API || 'http://localhost');
export const tuitionApi = createApiClient(process.env.NEXT_PUBLIC_TUITION_API || 'http://localhost');
export const accountingApi = createApiClient(process.env.NEXT_PUBLIC_ACCOUNTING_API || 'http://localhost');
