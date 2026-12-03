/**
 * Banner institucional (comunicados de la UGD) que se configura desde el panel administrativo.
 * Reglas de visibilidad compartidas por el login y el portal: publicado, con mensaje, en la ubicación
 * indicada y dentro de su vigencia (hora de Ecuador). Ante datos faltantes o inválidos usa los valores
 * por defecto y nunca bloquea la página.
 */

export type TipoBanner = 'info' | 'warning' | 'urgent' | 'success';
export type LugarBanner = 'login' | 'portal';
type UbicacionBanner = 'both' | LugarBanner;

/** Solo las claves del banner: es lo único que viaja al navegador. */
export interface AjustesBanner {
    banner_active?: string;
    banner_type?: string;
    banner_placement?: string;
    banner_title?: string;
    global_message?: string;
    banner_start_at?: string;
    banner_end_at?: string;
}

export interface BannerVisible {
    tipo: TipoBanner;
    titulo: string;
    mensaje: string;
    /** Identifica el contenido: si la UGD lo edita, el aviso vuelve a mostrarse aunque se haya cerrado. */
    firma: string;
}

const CLAVES_BANNER: (keyof AjustesBanner)[] = [
    'banner_active',
    'banner_type',
    'banner_placement',
    'banner_title',
    'global_message',
    'banner_start_at',
    'banner_end_at',
];

const TITULO_POR_DEFECTO = 'Aviso Institucional UGD';
const TIPOS: TipoBanner[] = ['info', 'warning', 'urgent', 'success'];
const UBICACIONES: UbicacionBanner[] = ['both', 'portal', 'login'];
const FORMATO_FECHA_HORA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/** Toma solo las claves del banner de todos los ajustes del sistema. */
export function extraerAjustesBanner(ajustes: Record<string, unknown> | null | undefined): AjustesBanner {
    const resultado: AjustesBanner = {};
    if (!ajustes || typeof ajustes !== 'object') return resultado;
    for (const clave of CLAVES_BANNER) {
        const valor = ajustes[clave];
        if (valor !== undefined && valor !== null) resultado[clave] = String(valor);
    }
    return resultado;
}

/** Fecha y hora actual en Ecuador con el mismo formato que guarda el panel ("YYYY-MM-DDTHH:mm"). */
function ahoraEnEcuador(ahora: Date): string {
    const partes = Object.fromEntries(
        new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Guayaquil',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        })
            .formatToParts(ahora)
            .map((p) => [p.type, p.value]),
    );
    return `${partes.year}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}`;
}

/** Límite de vigencia normalizado, o null si está vacío o no tiene un formato válido (se ignora). */
function limiteVigencia(valor?: string): string | null {
    const texto = valor?.trim() ?? '';
    return FORMATO_FECHA_HORA.test(texto) ? texto.slice(0, 16) : null;
}

/** Devuelve el banner que corresponde mostrar en ese lugar, o null si no aplica. */
export function bannerVisible(ajustes: AjustesBanner, lugar: LugarBanner, ahora: Date = new Date()): BannerVisible | null {
    if (ajustes.banner_active !== 'true') return null;

    const mensaje = ajustes.global_message?.trim() ?? '';
    if (!mensaje) return null;

    const ubicacion = UBICACIONES.includes(ajustes.banner_placement as UbicacionBanner)
        ? (ajustes.banner_placement as UbicacionBanner)
        : 'both';
    if (ubicacion !== 'both' && ubicacion !== lugar) return null;

    const actual = ahoraEnEcuador(ahora);
    const inicio = limiteVigencia(ajustes.banner_start_at);
    const fin = limiteVigencia(ajustes.banner_end_at);
    if (inicio && actual < inicio) return null;
    if (fin && actual > fin) return null;

    const tipo = TIPOS.includes(ajustes.banner_type as TipoBanner) ? (ajustes.banner_type as TipoBanner) : 'info';
    const titulo = ajustes.banner_title?.trim() || TITULO_POR_DEFECTO;
    return { tipo, titulo, mensaje, firma: `${titulo}\u0000${mensaje}` };
}
