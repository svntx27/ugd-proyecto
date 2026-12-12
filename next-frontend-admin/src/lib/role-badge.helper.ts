import type { Appointment, Representative } from "@/services/appointment.service";
import { rolDeRepresentante } from "@/lib/motivos-cita";

export interface RoleMeta {
    code: string;
    label: string;
    shortLabel: string;
    bgClass: string;
    borderClass: string;
    leftBorderClass: string;
    textClass: string;
    dotClass: string;
    description: string;
}

export const ROLE_CONFIGS: Record<string, RoleMeta> = {
    DIRECTOR: {
        code: "DIRECTOR",
        label: "Director de Unidad",
        shortLabel: "Director",
        bgClass: "bg-role-director-bg",
        borderClass: "border-role-director-border",
        leftBorderClass: "border-l-role-director-dot",
        textClass: "text-role-director",
        dotClass: "bg-role-director-dot",
        description: "Gestión ejecutiva y aprobación institucional UGD",
    },
    DESARROLLADOR: {
        code: "DESARROLLADOR",
        label: "Desarrollador de Sistemas",
        shortLabel: "Desarrollador",
        bgClass: "bg-role-dev-bg",
        borderClass: "border-role-dev-border",
        leftBorderClass: "border-l-role-dev-dot",
        textClass: "text-role-dev",
        dotClass: "bg-role-dev-dot",
        description: "Control técnico integral y arquitectura",
    },
    ANALISTA_PROCESOS: {
        code: "ANALISTA_PROCESOS",
        label: "Analista de Procesos",
        shortLabel: "Procesos",
        bgClass: "bg-role-process-bg",
        borderClass: "border-role-process-border",
        leftBorderClass: "border-l-role-process-dot",
        textClass: "text-role-process",
        dotClass: "bg-role-process-dot",
        description: "Gestión operativa de citas y trámites doctorales",
    },
    ANALISTA_TECNICO: {
        code: "ANALISTA_TECNICO",
        label: "Analista Técnico",
        shortLabel: "Técnico",
        bgClass: "bg-role-tech-bg",
        borderClass: "border-role-tech-border",
        leftBorderClass: "border-l-role-tech-dot",
        textClass: "text-role-tech",
        dotClass: "bg-role-tech-dot",
        description: "Soporte de infraestructura y diagnóstico operativo",
    },
    ESTUDIANTE: {
        code: "ESTUDIANTE",
        label: "Estudiante Doctorando",
        shortLabel: "Estudiante",
        bgClass: "bg-surface-subtle",
        borderClass: "border-border",
        leftBorderClass: "border-l-border-strong",
        textClass: "text-foreground-soft",
        dotClass: "bg-accent",
        description: "Estudiante del programa doctoral UCE",
    },
};

export function getRoleMeta(roleCode?: string | null): RoleMeta {
    if (!roleCode) {
        return {
            code: "ADMIN",
            label: "Administrador del Sistema",
            shortLabel: "Admin",
            bgClass: "bg-role-dev-bg",
            borderClass: "border-role-dev-border",
            leftBorderClass: "border-l-primary",
            textClass: "text-role-dev",
            dotClass: "bg-primary",
            description: "Personal administrativo de la unidad",
        };
    }

    const normalized = roleCode.toUpperCase().trim();
    if (ROLE_CONFIGS[normalized]) {
        return ROLE_CONFIGS[normalized];
    }

    return {
        code: normalized,
        label: normalized.replace(/_/g, " "),
        shortLabel: normalized.replace(/_/g, " "),
        bgClass: "bg-surface-hover",
        borderClass: "border-border",
        leftBorderClass: "border-l-primary",
        textClass: "text-foreground-soft",
        dotClass: "bg-muted-foreground",
        description: "Usuario con privilegios administrativos",
    };
}

/**
 * Resuelve el RoleMeta de un representante con fallback seguro cuando `roleCode` no viene poblado.
 */
export function getRepresentativeRoleMeta(rep?: Representative | null): RoleMeta {
    if (!rep) return getRoleMeta(null);
    if (rep.roleCode && ROLE_CONFIGS[rep.roleCode.toUpperCase().trim()]) {
        return getRoleMeta(rep.roleCode);
    }
    const inferred = rolDeRepresentante(rep);
    return inferred !== "GENERAL" ? getRoleMeta(inferred) : getRoleMeta(null);
}

/**
 * Resuelve el RoleMeta asociado a una cita buscando primero el representante en el mapa
 * y aplicando fallback seguro por nombre/cargo si la cita o representante no traen `roleCode`.
 */
export function getAppointmentRoleMeta(
    app: Pick<Appointment, "representative_id" | "lab_id" | "representative_nombre" | "lab_nombre">,
    representativesById?: Map<string, Representative>
): RoleMeta {
    const repId = String(app.representative_id ?? app.lab_id ?? "");
    const rep = repId ? representativesById?.get(repId) : undefined;
    if (rep) {
        return getRepresentativeRoleMeta(rep);
    }

    const inferred = rolDeRepresentante({
        title: undefined,
        nombre: app.representative_nombre || app.lab_nombre || null,
        roleCode: null,
    });
    return inferred !== "GENERAL" ? getRoleMeta(inferred) : getRoleMeta(null);
}
