import { defineMiddleware } from 'astro:middleware';
import type { AstroCookies } from 'astro';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY, AUTH_EXPIRY_KEY } from './lib/cookies';
import { fetchCitas, fetchSettings, SesionInvalidaError } from './lib/server-api';

const borrarCookiesSesion = (cookies: AstroCookies) => {
    cookies.delete(AUTH_TOKEN_KEY, { path: '/' });
    cookies.delete(AUTH_USER_KEY, { path: '/' });
    cookies.delete(AUTH_EXPIRY_KEY, { path: '/' });
};

const GUEST_ONLY_ROUTES = ['/login', '/register', '/activar'];

export const onRequest = defineMiddleware(async (context, next) => {
    const { url, cookies, redirect } = context;
    const pathname = url.pathname;

    // Ignorar recursos estáticos, imágenes y assets internos de Astro
    if (
        pathname.startsWith('/_astro') ||
        pathname.startsWith('/_image') ||
        pathname.startsWith('/favicon') ||
        /\.(png|jpe?g|gif|svg|webp|ico|css|js|woff2?|map)$/i.test(pathname)
    ) {
        return next();
    }

    const token = cookies.get(AUTH_TOKEN_KEY)?.value || null;
    const expiryStr = cookies.get(AUTH_EXPIRY_KEY)?.value || null;

    let isExpired = false;
    if (expiryStr) {
        const expiryTime = Number(expiryStr);
        if (!isNaN(expiryTime) && Date.now() >= expiryTime) {
            isExpired = true;
            // Destruir cookies en el servidor si ya expiró el tiempo de sesión
            borrarCookiesSesion(cookies);
        }
    }

    const isAuthenticated = Boolean(token && !isExpired);

    context.locals.token = isAuthenticated ? token : null;
    context.locals.isAuthenticated = isAuthenticated;

    const isGuestOnlyRoute = GUEST_ONLY_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));

    // Si la sesión no existe o ya venció e intenta acceder a una ruta protegida -> Redirigir al login
    if (!isAuthenticated && !isGuestOnlyRoute) {
        return redirect('/login', 302);
    }

    // Si el usuario ya está autenticado e intenta acceder a una ruta de invitados (login/activar/register) -> Redirigir al dashboard
    if (isAuthenticated && isGuestOnlyRoute) {
        return redirect('/', 302);
    }

    if (!isAuthenticated) return next();

    // Sesión revocada o plataforma en mantenimiento crítico: nunca servir el panel (ni desde caché).
    // Ajustes (lockdown) y citas (endpoint autenticado: detecta el 401) duran 2 s en memoria
    // y las páginas los reutilizan, así que la verificación casi no suma tiempo.
    try {
        await Promise.all([fetchSettings(token!), fetchCitas(token!)]);
        return await next();
    } catch (error) {
        if (!(error instanceof SesionInvalidaError)) throw error;
        borrarCookiesSesion(cookies);
        return redirect(error.motivo === 'lockdown' ? '/login?maintenance=true' : '/login', 302);
    }
});
