/**
 * Carga de datos en el servidor de Astro (SSR).
 * Cada página pide solo lo que muestra; si un endpoint falla, devuelve un valor vacío
 * para que la página se renderice igual. La excepción es una sesión que ya no vale (401) o la
 * plataforma en mantenimiento crítico: ahí se lanza SesionInvalidaError y el middleware
 * borra las cookies y redirige al login.
 */
import type { DoctorandoProfile } from '../types/student';
import type { Representative } from '../types';
import { conMemoria, olvidarSesion } from './server-cache';
import { normalizarCitas, type CitaConRepresentante } from './citas';
import { extraerAjustesBanner, type AjustesBanner } from './banner';

export { normalizarCitas, type CitaConRepresentante };

// 127.0.0.1 y no "localhost": en Windows "localhost" prueba primero IPv6 y cada petición se demora
const API_BASE = import.meta.env.PUBLIC_API_URL || import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000';

const PERFIL_TTL_MS = 2 * 60 * 1000;
// Ajustes globales: 30 s en memoria; los cambios en vivo (lockdown/banner) llegan por SSE (RealtimeSessionGuard)
const SETTINGS_TTL_MS = 30 * 1000;
// Estado operativo de agendas y citas: breve caché para evitar ráfagas al navegar
const ESTADO_OPERATIVO_TTL_MS = 5 * 1000;

export type SettingsMap = Record<string, any>;

/** La sesión ya no es válida: token revocado o cuenta inhabilitada (401), o plataforma en lockdown (503). */
export class SesionInvalidaError extends Error {
    constructor(public motivo: 'invalida' | 'lockdown') {
        super(motivo === 'lockdown' ? 'PLATFORM_LOCKDOWN' : 'SESION_INVALIDA');
    }
}

function invalidarSesion(token: string, motivo: 'invalida' | 'lockdown'): never {
    olvidarSesion(token);
    throw new SesionInvalidaError(motivo);
}


async function getJson<T>(token: string, path: string, vacio: T): Promise<T> {
    try {
        const res = await fetch(`${API_BASE}${path}`, {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        });
        if (res.status === 401) invalidarSesion(token, 'invalida');
        if (res.status === 503) {
            const cuerpo = await res.json().catch(() => null);
            if (cuerpo?.code === 'PLATFORM_LOCKDOWN') invalidarSesion(token, 'lockdown');
            return vacio;
        }
        return res.ok ? ((await res.json()) as T) : vacio;
    } catch (error) {
        if (error instanceof SesionInvalidaError) throw error;
        console.error(`Error al consultar ${path}:`, error);
        return vacio;
    }
}

export function fetchPerfil(token: string): Promise<DoctorandoProfile | null> {
    return conMemoria(
        `perfil:${token}`,
        PERFIL_TTL_MS,
        async () => {
            const data = await getJson<any>(token, '/api/auth/me', null);
            return data?.user?.doctorando || data?.doctorando || null;
        },
        (perfil) => perfil !== null,
    );
}

export function fetchSettings(token: string): Promise<SettingsMap> {
    return conMemoria(
        `ajustes:${token}`,
        SETTINGS_TTL_MS,
        async () => {
            const lista = await getJson<any[]>(token, '/api/settings', []);
            const mapa: SettingsMap = {};
            if (Array.isArray(lista)) lista.forEach((s) => s?.key && (mapa[s.key] = s.value));
            // /api/settings es público: el mantenimiento crítico se detecta por su valor
            if (mapa.system_status === 'lockdown') invalidarSesion(token, 'lockdown');
            return mapa;
        },
        (mapa) => Object.keys(mapa).length > 0,
    );
}

/**
 * Ajustes del banner institucional para páginas sin sesión (login). La consulta se hace desde el
 * servidor de Astro y al navegador solo llegan las claves del banner, nunca el resto de ajustes.
 */
export function fetchAjustesBannerPublicos(): Promise<AjustesBanner> {
    return conMemoria(
        'banner-publico',
        SETTINGS_TTL_MS,
        async () => {
            try {
                const res = await fetch(`${API_BASE}/api/settings`, { signal: AbortSignal.timeout(5000) });
                if (!res.ok) return {};
                const lista = await res.json();
                const mapa: SettingsMap = {};
                if (Array.isArray(lista)) lista.forEach((s) => s?.key && (mapa[s.key] = s.value));
                return extraerAjustesBanner(mapa);
            } catch (error) {
                console.error('Error al consultar el banner institucional:', error);
                return {};
            }
        },
        (ajustes) => Object.keys(ajustes).length > 0,
    );
}

export function fetchRepresentantes(token: string): Promise<Representative[]> {
    return conMemoria(
        `representantes:${token}`,
        ESTADO_OPERATIVO_TTL_MS,
        async () => {
            const data = await getJson<Representative[]>(token, '/api/representatives', []);
            return Array.isArray(data) ? data : [];
        },
        (lista) => lista.length > 0,
    );
}

/** Citas del doctorando. */
export function fetchCitas(token: string): Promise<CitaConRepresentante[]> {
    return conMemoria(`citas:${token}`, ESTADO_OPERATIVO_TTL_MS, async () => {
        const data = await getJson<any[]>(token, '/api/appointments/mis-citas', []);
        return normalizarCitas(Array.isArray(data) ? data : []);
    });
}

/** Una cita del doctorando, solo si pertenece a su listado; null si no existe o no es suya. */
export async function fetchCita(token: string, id: string | undefined): Promise<CitaConRepresentante | null> {
    if (!id || !/^\d+$/.test(id)) return null;
    const citas = await fetchCitas(token);
    return citas.find((c) => String(c.id) === id) || null;
}

/** Datos para la vista de agendamiento (/agendar/[id]). */
export async function fetchServerBookingData(token: string, labId: string) {
    const [representantes, settings] = await Promise.all([fetchRepresentantes(token), fetchSettings(token)]);
    return {
        representative: representantes.find((r: any) => String(r.id) === String(labId)) || null,
        settings,
    };
}
