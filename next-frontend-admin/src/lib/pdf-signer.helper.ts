import { Representative } from "@/services/appointment.service";

export type PdfSignerMode = "directory" | "custom" | "generic";
export type PdfSignerCondition = "TITULAR" | "SUBROGANTE" | "ENCARGADO";

export const PDF_SIGNER_DEFAULT_SETTINGS: Record<string, string> = {
    pdf_signer_mode: "directory",
    pdf_signer_rep_id: "",
    pdf_signer_condition: "TITULAR",
    pdf_signer_custom_name: "",
    pdf_signer_custom_title: "Dirección General de Posgrado",
};

export interface ResolvedPdfSigner {
    signerName: string | null;
    signerTitle: string;
    signerDepartment: string;
    usedFallback: boolean;
    warningMessage: string | null;
}

function buildConditionTitle(condition: PdfSignerCondition, baseRep?: Representative | null): string {
    if (condition === "SUBROGANTE") {
        return "Director(a) Subrogante (S) de la Unidad de Gestión de Doctorados (UGD)";
    }
    if (condition === "ENCARGADO") {
        return "Director(a) Encargado(a) (E) de la Unidad de Gestión de Doctorados (UGD)";
    }

    // TITULAR
    if (baseRep) {
        const isDirector =
            baseRep.roleCode === "DIRECTOR" || (baseRep.title || "").toLowerCase().includes("director");
        if (!isDirector && baseRep.title) {
            return `${baseRep.title} • Unidad de Gestión de Doctorados (UGD)`;
        }
    }
    return "Director de la Unidad de Gestión de Doctorados (UGD)";
}

/**
 * Resuelve de manera determinística y blindada la Autoridad Firmante para los PDFs oficiales UGD.
 * Garantiza que jamás se imprima el nombre de un funcionario bloqueado o eliminado.
 */
export function resolvePdfSigner(
    settings?: Record<string, string> | null,
    representatives: Representative[] = []
): ResolvedPdfSigner {
    const mode = ((settings?.pdf_signer_mode as PdfSignerMode) || "directory") as PdfSignerMode;
    const condition = ((settings?.pdf_signer_condition as PdfSignerCondition) || "TITULAR") as PdfSignerCondition;
    const repIdRaw = (settings?.pdf_signer_rep_id || "").trim();
    const customName = (settings?.pdf_signer_custom_name || "").trim();
    const customTitle = (settings?.pdf_signer_custom_title || "").trim();

    const defaultDepartment = "Dirección General de Posgrado • Universidad Central del Ecuador";

    // 1. Modo Genérico Institucional (sin nombre propio)
    if (mode === "generic") {
        return {
            signerName: null,
            signerTitle: "Dirección de la Unidad de Gestión de Doctorados (UGD)",
            signerDepartment: defaultDepartment,
            usedFallback: false,
            warningMessage: null,
        };
    }

    // 2. Modo Autoridad Superior / Externa (manual)
    if (mode === "custom") {
        return {
            signerName: customName || null,
            signerTitle: customTitle || "Dirección General de Posgrado",
            signerDepartment: "Universidad Central del Ecuador",
            usedFallback: false,
            warningMessage: !customTitle
                ? "No se especificó el cargo de la autoridad externa; se aplicará 'Dirección General de Posgrado'."
                : null,
        };
    }

    // 3. Modo Directorio UGD (con validaciones de cuenta activa y fallbacks automáticos)
    const activeReps = representatives.filter((r) => r.userIsActive !== false);
    const activeDirectors = activeReps.filter(
        (r) => r.roleCode === "DIRECTOR" || (r.title || "").toLowerCase().includes("director")
    );

    // 3a. Si existe un representante explícitamente configurado en Ajustes
    if (repIdRaw) {
        const configuredRep = representatives.find((r) => String(r.id) === repIdRaw);

        if (configuredRep && configuredRep.userIsActive !== false) {
            return {
                signerName: configuredRep.nombre || configuredRep.name || null,
                signerTitle: buildConditionTitle(condition, configuredRep),
                signerDepartment: defaultDepartment,
                usedFallback: false,
                warningMessage: null,
            };
        }

        // El funcionario configurado fue bloqueado o eliminado -> Fallback automático
        const fallbackDirector = activeDirectors[0] || null;
        if (fallbackDirector) {
            return {
                signerName: fallbackDirector.nombre || fallbackDirector.name || null,
                signerTitle: buildConditionTitle("TITULAR", fallbackDirector),
                signerDepartment: defaultDepartment,
                usedFallback: true,
                warningMessage: configuredRep
                    ? `La cuenta de "${configuredRep.nombre || configuredRep.name}" se encuentra bloqueada/inactiva. El sistema usará automáticamente a "${fallbackDirector.nombre || fallbackDirector.name}" hasta que actualices este ajuste.`
                    : `La autoridad seleccionada anteriormente ya no existe en el directorio. El sistema usará automáticamente a "${fallbackDirector.nombre || fallbackDirector.name}".`,
            };
        }

        return {
            signerName: null,
            signerTitle: "Dirección de la Unidad de Gestión de Doctorados (UGD)",
            signerDepartment: defaultDepartment,
            usedFallback: true,
            warningMessage: configuredRep
                ? `La cuenta de "${configuredRep.nombre || configuredRep.name}" está bloqueada y no hay otro Director activo. Los PDFs saldrán con el cargo institucional genérico.`
                : "La autoridad seleccionada ya no existe y no hay Directores activos. Los PDFs saldrán con el cargo institucional genérico.",
        };
    }

    // 3b. Selección automática del primer Director activo cuando no se fijó ID específico
    if (activeDirectors.length > 0) {
        const primaryDirector = activeDirectors[0];
        return {
            signerName: primaryDirector.nombre || primaryDirector.name || null,
            signerTitle: buildConditionTitle(condition, primaryDirector),
            signerDepartment: defaultDepartment,
            usedFallback: false,
            warningMessage:
                activeDirectors.length > 1
                    ? `Existen ${activeDirectors.length} Directores activos en el directorio. Selecciona explícitamente cuál firmará la documentación oficial.`
                    : null,
        };
    }

    // 3c. Sin Directores activos en la unidad -> Fallback limpio a cargo genérico
    return {
        signerName: null,
        signerTitle: "Dirección de la Unidad de Gestión de Doctorados (UGD)",
        signerDepartment: defaultDepartment,
        usedFallback: true,
        warningMessage:
            "Actualmente no existe un Director con cuenta activa en el directorio UGD. Los documentos usarán automáticamente el pie institucional genérico.",
    };
}
