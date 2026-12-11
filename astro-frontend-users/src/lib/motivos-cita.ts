/**
 * Catálogo oficial de motivos de cita por rol del representante UGD.
 * - ANALISTA_TECNICO (Andrés) y ANALISTA_PROCESOS (Abigail) usan catálogo jerárquico en cascada.
 * - DIRECTOR y GENERAL conservan listas planas como respaldo.
 * Definido en TypeScript estático para empaquetado seguro en SSR y cliente.
 */
import type { Representative } from '../types';

export type RolRepresentante = 'DIRECTOR' | 'ANALISTA_PROCESOS' | 'ANALISTA_TECNICO' | 'GENERAL';
export type TipoCategoriaMotivo = 'oficial' | 'sistema';

export interface SubcategoriaMotivo {
    readonly id: string;
    readonly nombre: string;
    readonly opciones: readonly string[];
}

export interface CategoriaMotivo {
    readonly id: string;
    readonly nombre: string;
    readonly tipo: TipoCategoriaMotivo;
    readonly subcategorias: readonly SubcategoriaMotivo[];
}

export const OTRO_MOTIVO = 'Otro motivo';

/** Catálogo jerárquico oficial para roles con agenda estructurada. */
export const AGENDA_MOTIVOS_POR_ROL: Partial<Record<RolRepresentante, readonly CategoriaMotivo[]>> = {
    ANALISTA_TECNICO: [
        {
            id: 'contratos-y-adendas',
            nombre: 'Contratos y Adendas',
            tipo: 'oficial',
            subcategorias: [
                {
                    id: 'contratos',
                    nombre: 'Contratos',
                    opciones: [
                        'Contrato de beca con universidad cooperante',
                        'Contrato de licencia con remuneración y disminución de carga horaria',
                        'Contrato de disminución de carga horaria',
                        'Contrato de licencia sin remuneración',
                    ],
                },
                {
                    id: 'adendas',
                    nombre: 'Adendas',
                    opciones: [
                        'Adendas contrato de beca con universidad cooperante',
                        'Adendas contrato de licencia con remuneración y disminución de carga horaria',
                        'Adendas contrato de disminución de carga horaria',
                        'Adendas contrato de licencia sin remuneración',
                    ],
                },
            ],
        },
        {
            id: 'devengamiento',
            nombre: 'Devengamiento',
            tipo: 'oficial',
            subcategorias: [
                {
                    id: 'devengamiento-general',
                    nombre: 'Devengamiento',
                    opciones: [],
                },
            ],
        },
        {
            id: 'notificacion-movilidad',
            nombre: 'Notificación de Movilidad (Salida y Reintegro)',
            tipo: 'oficial',
            subcategorias: [
                {
                    id: 'salida-al-exterior',
                    nombre: 'Salida al exterior',
                    opciones: [],
                },
                {
                    id: 'reintegro-del-exterior',
                    nombre: 'Reintegro del exterior',
                    opciones: [],
                },
                {
                    id: 'certificado-gestion-visado',
                    nombre: 'Certificado para gestión de visado',
                    opciones: [],
                },
            ],
        },
        {
            id: 'seguimiento-estancia-exterior',
            nombre: 'Seguimiento de Actividades Durante Estancia en el Exterior',
            tipo: 'oficial',
            subcategorias: [
                {
                    id: 'seguimiento-de-actividades',
                    nombre: 'Seguimiento de actividades',
                    opciones: [],
                },
            ],
        },
        {
            id: 'registro-proyecto-investigacion-doctoral',
            nombre: 'Registro de Proyecto de Investigación Doctoral',
            tipo: 'oficial',
            subcategorias: [
                {
                    id: 'registro-proyecto-carga-horaria',
                    nombre: 'Registro de proyecto de investigación – Carga horaria',
                    opciones: [],
                },
            ],
        },
        {
            id: 'otros-sistema',
            nombre: 'Otros motivos / Consultas del sistema',
            tipo: 'sistema',
            subcategorias: [
                {
                    id: 'soporte-plataforma',
                    nombre: 'Consultas de plataforma',
                    opciones: [
                        'Problemas para ingresar al portal',
                        'Actualización de correo o datos de contacto',
                        'Ayuda con el agendamiento de citas',
                        'Problemas al ver mi información en el portal',
                        'Otra consulta técnica sobre el sistema',
                    ],
                },
                {
                    id: 'otro-motivo',
                    nombre: OTRO_MOTIVO,
                    opciones: [],
                },
            ],
        },
    ],
    ANALISTA_PROCESOS: [
        {
            id: 'beneficios-contratos-de-beca',
            nombre: 'Beneficios de Contratos de Beca',
            tipo: 'oficial',
            subcategorias: [
                {
                    id: 'arribo-delegaciones',
                    nombre: 'Arribo delegaciones universidades cooperantes',
                    opciones: [
                        'Compra de pasajes y hospedaje de delegaciones',
                        'Pago tutorías contratos de beca',
                        'Pago coordinación contratos de beca',
                    ],
                },
                {
                    id: 'aranceles-universitarios',
                    nombre: 'Aranceles universitarios',
                    opciones: [
                        'Pago de matrícula',
                        'Pago por defensa de tesis y expedición de título',
                    ],
                },
                {
                    id: 'pasajes-y-manutencion',
                    nombre: 'Pasajes y manutención becarios',
                    opciones: [
                        'Compra de pasajes docentes',
                        'Solicitud de manutención',
                    ],
                },
                {
                    id: 'reembolso',
                    nombre: 'Reembolso',
                    opciones: [
                        'Autorización de reembolso',
                        'Solicitud de reembolso',
                    ],
                },
            ],
        },
        {
            id: 'financiamiento-proyectos-articulos-ponencias',
            nombre: 'Financiamiento Proyectos, Artículos y Ponencias',
            tipo: 'oficial',
            subcategorias: [
                {
                    id: 'proyectos-doctorales',
                    nombre: 'Proyectos doctorales',
                    opciones: [],
                },
                {
                    id: 'publicaciones-revistas-indexadas',
                    nombre: 'Publicaciones en revistas indexadas',
                    opciones: [],
                },
                {
                    id: 'presentacion-de-ponencias',
                    nombre: 'Presentación de ponencias',
                    opciones: [],
                },
            ],
        },
        {
            id: 'otros-sistema',
            nombre: 'Otros motivos / Gestión general',
            tipo: 'sistema',
            subcategorias: [
                {
                    id: 'gestiones-generales',
                    nombre: 'Consultas y gestiones generales',
                    opciones: [
                        'Entrega de informe de avance',
                        'Trámite de adenda al contrato de beca',
                        'Requisitos de graduación y cierre del contrato',
                        'Inicio o seguimiento del devengamiento',
                        'Actualización de datos del expediente',
                        'Entrega o revisión de documentación',
                    ],
                },
                {
                    id: 'otro-motivo',
                    nombre: OTRO_MOTIVO,
                    opciones: [],
                },
            ],
        },
    ],
};

/** Listas planas de respaldo (Director y otros asesores sin agenda jerárquica). */
export const MOTIVOS_POR_ROL: Record<RolRepresentante, readonly string[]> = {
    DIRECTOR: [
        'Reunión sobre el estado de mi expediente doctoral',
        'Firma o aprobación de documentos oficiales',
        'Solicitud de adenda o prórroga del contrato de beca',
        'Consulta sobre el periodo de devengamiento',
        'Consulta sobre el convenio con la institución de destino',
        'Situación legal o de cobro del expediente',
    ],
    ANALISTA_PROCESOS: [
        'Entrega de informe de avance',
        'Trámite de adenda al contrato de beca',
        'Requisitos de graduación y cierre del contrato',
        'Inicio o seguimiento del devengamiento',
        'Actualización de datos del expediente',
        'Entrega o revisión de documentación',
    ],
    ANALISTA_TECNICO: [
        'Problemas para ingresar al portal',
        'Actualización de correo o datos de contacto',
        'Ayuda con el agendamiento de citas',
        'Problemas al ver mi información en el portal',
        'Otra consulta técnica sobre el sistema',
    ],
    GENERAL: [
        'Consulta sobre mi expediente doctoral',
        'Entrega de documentación',
        'Consulta sobre contrato y adendas',
        'Consulta sobre devengamiento',
    ],
};

const quitarTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Resuelve el rol del representante para seleccionar su catálogo de motivos:
 * 1. `roleCode` del usuario vinculado (fuente principal)
 * 2. Cargo (`title`)
 * 3. Nombre del representante como respaldo secundario (Andrés / Abigail)
 * 4. `GENERAL` por defecto
 */
export function rolDeRepresentante(
    rep: Pick<Representative, 'title'> & { nombre?: string | null; name?: string | null; roleCode?: string | null }
): RolRepresentante {
    if (rep.roleCode && rep.roleCode in MOTIVOS_POR_ROL) return rep.roleCode as RolRepresentante;

    const cargo = quitarTildes(rep.title || '');
    if (cargo.includes('director')) return 'DIRECTOR';
    if (cargo.includes('proceso')) return 'ANALISTA_PROCESOS';
    if (cargo.includes('tecnic')) return 'ANALISTA_TECNICO';

    const nombre = quitarTildes(rep.nombre || rep.name || '');
    if (nombre.includes('andres')) return 'ANALISTA_TECNICO';
    if (nombre.includes('abigail')) return 'ANALISTA_PROCESOS';

    return 'GENERAL';
}

/**
 * Construye el texto resumido `materia` a guardar en la cita:
 * - "Otro motivo": "Otro motivo"
 * - Con tercer nivel: "Categoría — Opción final"
 * - Sin tercer nivel: "Categoría — Subcategoría" (o solo "Categoría" si ambos nombres coinciden)
 */
export function formatearMotivoCita(
    categoria?: CategoriaMotivo,
    subcategoria?: SubcategoriaMotivo,
    opcion?: string
): string {
    if (!categoria || !subcategoria) return '';

    if (subcategoria.nombre === OTRO_MOTIVO) {
        return OTRO_MOTIVO;
    }

    if (subcategoria.opciones.length > 0) {
        return opcion ? `${categoria.nombre} — ${opcion}` : '';
    }

    if (quitarTildes(categoria.nombre) === quitarTildes(subcategoria.nombre)) {
        return categoria.nombre;
    }

    return `${categoria.nombre} — ${subcategoria.nombre}`;
}
