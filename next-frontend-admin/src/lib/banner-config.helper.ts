export type BannerType = "info" | "warning" | "urgent" | "success";
export type BannerPlacement = "both" | "portal" | "login";

export const BANNER_DEFAULT_SETTINGS: Record<string, string> = {
    banner_active: "false",
    banner_type: "info",
    banner_placement: "both",
    banner_title: "Aviso Institucional UGD",
    global_message: "",
    banner_start_at: "",
    banner_end_at: "",
};

export interface BannerTypeMeta {
    value: BannerType;
    label: string;
    sublabel: string;
    badgeLabel: string;
    dotClass: string;
    containerClass: string;
    iconClass: string;
    badgeClass: string;
}

export const BANNER_TYPE_CONFIG: Record<BannerType, BannerTypeMeta> = {
    info: {
        value: "info",
        label: "Informativo General",
        sublabel: "Recordatorios, requisitos y comunicados habituales",
        badgeLabel: "Comunicado Oficial UGD",
        dotClass: "bg-info-dot",
        containerClass: "bg-info-bg border-info-border",
        iconClass: "text-info",
        badgeClass: "text-info",
    },
    warning: {
        value: "warning",
        label: "Aviso Operativo / Horarios",
        sublabel: "Cambios de jornada, mantenimiento parcial o plazos",
        badgeLabel: "Aviso Operativo",
        dotClass: "bg-warning-dot",
        containerClass: "bg-warning-bg border-warning-border",
        iconClass: "text-warning",
        badgeClass: "text-warning",
    },
    urgent: {
        value: "urgent",
        label: "Urgente / Suspensión",
        sublabel: "Cierre de atención presencial o alertas críticas",
        badgeLabel: "Aviso Urgente",
        dotClass: "bg-destructive",
        containerClass: "bg-destructive-bg border-destructive-border",
        iconClass: "text-destructive",
        badgeClass: "text-destructive-text",
    },
    success: {
        value: "success",
        label: "Habilitación / Novedad",
        sublabel: "Apertura de cupos, nuevas fechas o restablecimiento",
        badgeLabel: "Novedad UGD",
        dotClass: "bg-success-dot",
        containerClass: "bg-success-bg border-success-border",
        iconClass: "text-success",
        badgeClass: "text-success",
    },
};

export interface BannerPlacementOption {
    value: BannerPlacement;
    label: string;
    shortLabel: string;
    sublabel: string;
    dotClass: string;
}

export const BANNER_PLACEMENT_OPTIONS: BannerPlacementOption[] = [
    {
        value: "both",
        label: "Login y Portal Estudiantil",
        shortLabel: "Login y Portal",
        sublabel: "Visible antes y después de iniciar sesión (público)",
        dotClass: "bg-primary",
    },
    {
        value: "portal",
        label: "Solo Portal Estudiantil",
        shortLabel: "Solo Portal",
        sublabel: "Visible únicamente para estudiantes con sesión activa",
        dotClass: "bg-gold",
    },
    {
        value: "login",
        label: "Solo Pantalla de Login",
        shortLabel: "Solo Login",
        sublabel: "Aviso previo en la pantalla de acceso (público)",
        dotClass: "bg-info-dot",
    },
];

export interface BannerTemplate {
    id: string;
    label: string;
    sublabel: string;
    dotClass: string;
    type?: BannerType;
    placement?: BannerPlacement;
    title?: string;
    message?: string;
}

export const BANNER_TEMPLATES: BannerTemplate[] = [
    {
        id: "custom",
        label: "Redacción personalizada",
        sublabel: "Edita libremente título, tipo y mensaje",
        dotClass: "bg-muted-subtle",
    },
    {
        id: "suspension",
        label: "Suspensión de atención presencial",
        sublabel: "Aplica formato urgente para cierre temporal",
        dotClass: "bg-destructive",
        type: "urgent",
        placement: "both",
        title: "Suspensión Temporal de Atención Presencial",
        message:
            "Se informa a los estudiantes de doctorado que no habrá atención presencial durante la fecha indicada. Las citas serán reprogramadas oportunamente por la UGD.",
    },
    {
        id: "requisitos",
        label: "Recordatorio de documentación",
        sublabel: "Aplica formato informativo para citas presenciales",
        dotClass: "bg-info-dot",
        type: "info",
        placement: "portal",
        title: "Requisitos para Atención Presencial",
        message:
            "Recuerda presentarte con 5 minutos de anticipación portando tu cédula y la documentación impresa correspondiente a tu trámite doctoral.",
    },
    {
        id: "horario",
        label: "Cambio de horario / jornada especial",
        sublabel: "Aplica formato operativo para ajustes de horario",
        dotClass: "bg-warning-dot",
        type: "warning",
        placement: "both",
        title: "Ajuste Temporal en Horario de Atención",
        message:
            "Por disposición institucional, la jornada de atención presencial de la UGD tendrá un horario especial. Verifica la disponibilidad actualizada en el calendario.",
    },
    {
        id: "habilitacion",
        label: "Apertura de nuevos cupos",
        sublabel: "Aplica formato de novedad/habilitación",
        dotClass: "bg-success-dot",
        type: "success",
        placement: "portal",
        title: "Nuevos Turnos Disponibles",
        message:
            "Se han habilitado nuevos horarios de atención presencial en la Unidad de Gestión de Doctorados. Ya puedes agendar tu cita desde el calendario.",
    },
];

export function resolveBannerType(raw?: string): BannerType {
    if (raw === "info" || raw === "warning" || raw === "urgent" || raw === "success") {
        return raw;
    }
    return "info";
}

export function resolveBannerPlacement(raw?: string): BannerPlacement {
    if (raw === "both" || raw === "portal" || raw === "login") {
        return raw;
    }
    return "both";
}

export function isBannerScheduleInvalid(startAt?: string, endAt?: string): boolean {
    if (!startAt || !endAt) return false;
    const startMs = Date.parse(startAt);
    const endMs = Date.parse(endAt);
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
    return endMs <= startMs;
}

function formatLocalDateTime(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("es-EC", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

export function formatBannerScheduleSummary(startAt?: string, endAt?: string): string {
    if (!startAt && !endAt) {
        return "Vigencia permanente mientras esté publicado.";
    }
    if (startAt && endAt) {
        return `Del ${formatLocalDateTime(startAt)} al ${formatLocalDateTime(endAt)}.`;
    }
    if (startAt) {
        return `Visible desde el ${formatLocalDateTime(startAt)}.`;
    }
    return `Visible hasta el ${formatLocalDateTime(endAt!)}.`;
}
