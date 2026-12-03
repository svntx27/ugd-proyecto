"use client";

import React, { useMemo } from "react";
import { FileSignature, ShieldCheck, AlertTriangle, Lock } from "lucide-react";
import { CustomSelect, CustomSelectOption } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import { Representative } from "@/services/appointment.service";
import {
    PdfSignerCondition,
    PdfSignerMode,
    resolvePdfSigner,
} from "@/lib/pdf-signer.helper";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { SettingsField } from "./SettingsField";

export interface DocumentSignerSectionProps {
    settings: Record<string, string>;
    onSettingsChange: (newSettings: Record<string, string>) => void;
    representatives: Representative[];
    canEdit: boolean;
}

const MODE_OPTIONS: CustomSelectOption[] = [
    {
        value: "directory",
        label: "Autoridad del Directorio UGD",
        sublabel: "Selecciona un Director o funcionario con cuenta activa",
        dotClass: "bg-primary",
    },
    {
        value: "custom",
        label: "Autoridad Superior / Externa",
        sublabel: "Posgrado, Vicerrectorado o autoridad designada fuera del padrón",
        dotClass: "bg-gold",
    },
    {
        value: "generic",
        label: "Pie Institucional Genérico",
        sublabel: "Solo cargo de la Unidad sin nombre personal",
        dotClass: "bg-muted-subtle",
    },
];

const CONDITION_OPTIONS: CustomSelectOption[] = [
    {
        value: "TITULAR",
        label: "Titular",
        sublabel: "Director de la Unidad de Gestión de Doctorados (UGD)",
        dotClass: "bg-success-dot",
    },
    {
        value: "SUBROGANTE",
        label: "Subrogante (S)",
        sublabel: "Reemplazo temporal por ausencia del titular",
        dotClass: "bg-gold",
    },
    {
        value: "ENCARGADO",
        label: "Encargado (E)",
        sublabel: "Designación temporal por vacancia del puesto",
        dotClass: "bg-info-dot",
    },
];

export function DocumentSignerSection({
    settings,
    onSettingsChange,
    representatives,
    canEdit,
}: DocumentSignerSectionProps) {
    const mode = ((settings.pdf_signer_mode as PdfSignerMode) || "directory") as PdfSignerMode;
    const condition = ((settings.pdf_signer_condition as PdfSignerCondition) || "TITULAR") as PdfSignerCondition;
    const selectedRepId = settings.pdf_signer_rep_id || "";

    const repOptions: CustomSelectOption[] = useMemo(() => {
        const activeReps = representatives.filter((r) => r.userIsActive !== false);
        const sorted = [...activeReps].sort((a, b) => {
            const aDir = a.roleCode === "DIRECTOR" ? 0 : 1;
            const bDir = b.roleCode === "DIRECTOR" ? 0 : 1;
            return aDir - bDir;
        });

        return [
            {
                value: "",
                label: "Automático (Director UGD activo principal)",
                sublabel: "Toma automáticamente al Director activo registrado",
                dotClass: "bg-primary",
            },
            ...sorted.map((rep) => ({
                value: String(rep.id),
                label: rep.nombre || rep.name || `ID #${rep.id}`,
                sublabel: `${rep.title || "Funcionario UGD"}${rep.roleCode === "DIRECTOR" ? " • Rol Dirección" : ""}`,
                dotClass: rep.roleCode === "DIRECTOR" ? "bg-gold" : "bg-success-dot",
            })),
        ];
    }, [representatives]);

    const resolvedPreview = useMemo(
        () => resolvePdfSigner(settings, representatives),
        [settings, representatives]
    );

    const updateField = (key: string, value: string) => {
        if (!canEdit) return;
        onSettingsChange({
            ...settings,
            [key]: value,
        });
    };

    return (
        <div>
            <SettingsSectionCard
                icon={FileSignature}
                iconTone="gold"
                title="Autoridad Firmante en Fichas PDF"
                description="Define quién suscribe con firma electrónica las fichas técnicas de expedientes."
                headerAction={
                    !canEdit ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface-subtle text-foreground-muted border border-border">
                            <Lock className="w-3 h-3" /> Solo Lectura
                        </span>
                    ) : undefined
                }
            >
                <div className="space-y-5">
                    {/* Alerta preventiva automática */}
                    {resolvedPreview.warningMessage && (
                        <div className="p-3.5 rounded-xl bg-warning-bg border border-warning-border text-xs text-warning flex items-start gap-2.5">
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-warning" />
                            <p className="leading-relaxed font-medium">{resolvedPreview.warningMessage}</p>
                        </div>
                    )}

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                        {/* Columna izquierda: Configuración */}
                        <div className="xl:col-span-7 space-y-4">
                            <SettingsField label="Modalidad de Suscripción Oficial">
                                <CustomSelect
                                    value={mode}
                                    onChange={(val) => updateField("pdf_signer_mode", val)}
                                    options={MODE_OPTIONS}
                                    disabled={!canEdit}
                                />
                            </SettingsField>

                            {mode === "directory" && (
                                <div className="space-y-4">
                                    <SettingsField label="Autoridad Asignada (Cuentas Activas)">
                                        <CustomSelect
                                            value={selectedRepId}
                                            onChange={(val) => updateField("pdf_signer_rep_id", val)}
                                            options={repOptions}
                                            placeholder="Seleccione funcionario firmante..."
                                            disabled={!canEdit}
                                        />
                                    </SettingsField>

                                    <SettingsField label="Calidad del Cargo">
                                        <CustomSelect
                                            value={condition}
                                            onChange={(val) => updateField("pdf_signer_condition", val)}
                                            options={CONDITION_OPTIONS}
                                            disabled={!canEdit}
                                        />
                                    </SettingsField>
                                </div>
                            )}

                            {mode === "custom" && (
                                <div className="space-y-4">
                                    <SettingsField label="Nombre Completo de la Autoridad (Opcional)">
                                        <Input
                                            value={settings.pdf_signer_custom_name || ""}
                                            onChange={(e) => updateField("pdf_signer_custom_name", e.target.value)}
                                            disabled={!canEdit}
                                            placeholder="Ej: Dr. Juan Pérez, Ph.D."
                                            className="bg-card border-input rounded-xl text-xs sm:text-sm"
                                        />
                                    </SettingsField>

                                    <SettingsField label="Cargo o Instancia Suscriptora">
                                        <Input
                                            value={settings.pdf_signer_custom_title || ""}
                                            onChange={(e) => updateField("pdf_signer_custom_title", e.target.value)}
                                            disabled={!canEdit}
                                            placeholder="Ej: Director General de Posgrado"
                                            className="bg-card border-input rounded-xl text-xs sm:text-sm"
                                        />
                                    </SettingsField>
                                </div>
                            )}

                            {mode === "generic" && (
                                <p className="text-xs text-muted-foreground leading-relaxed pt-1">
                                    Los documentos PDF se emitirán únicamente con el pie de cargo institucional de la Unidad, sin vincular un nombre personal específico.
                                </p>
                            )}
                        </div>

                        {/* Columna derecha: Vista Previa directa (sin doble caja) */}
                        <div className="xl:col-span-5 xl:border-l xl:border-border-subtle xl:pl-8 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                    <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                                    Vista Previa en PDF
                                </span>
                                <span className="text-[11px] text-muted-subtle">
                                    Formato FirmaEC
                                </span>
                            </div>

                            <div className="py-7 px-5 rounded-xl bg-surface-subtle/50 border border-border text-center space-y-1.5">
                                <div className="h-10 flex items-end justify-center pb-1">
                                    <div className="w-44 border-b border-foreground" />
                                </div>
                                {resolvedPreview.signerName && (
                                    <p className="font-bold text-xs uppercase text-foreground tracking-wide pt-1">
                                        {resolvedPreview.signerName}
                                    </p>
                                )}
                                <p
                                    className={
                                        resolvedPreview.signerName
                                            ? "text-[11px] font-semibold text-foreground-soft leading-snug"
                                            : "font-bold text-xs uppercase text-foreground pt-1 leading-snug"
                                    }
                                >
                                    {resolvedPreview.signerTitle}
                                </p>
                                <p className="text-[10px] text-muted-foreground leading-snug">
                                    {resolvedPreview.signerDepartment}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </SettingsSectionCard>
        </div>
    );
}
