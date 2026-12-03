import axios from 'axios';
import { getStoredToken } from '../store/useAuthStore';
import { cerrarSesionForzada, motivoDeRespuesta } from './sesion';

const api = axios.create({
    baseURL: import.meta.env.PUBLIC_API_URL || import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000',
});

api.interceptors.request.use((config) => {
    const token = getStoredToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        // 401 o PLATFORM_LOCKDOWN cierran la sesión; SERVICE_OFFLINE solo bloquea el agendamiento
        // y lo maneja cada pantalla, sin sacar al estudiante de su panel.
        const motivo = error.response ? motivoDeRespuesta(error.response.status, error.response.data) : null;
        if (motivo && getStoredToken()) cerrarSesionForzada(motivo);
        return Promise.reject(error);
    }
);

export default api;
