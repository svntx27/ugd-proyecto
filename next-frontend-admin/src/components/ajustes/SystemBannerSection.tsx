"use client";

import React, { useState } from "react";
import {
    Megaphone,
    Eye,
    EyeOff,
    Mail,
    Info,
    AlertTriangle,
    AlertOctagon,
    CheckCircle2,
    Sparkles,
    CalendarClock,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CustomSelect, CustomSelectOption } from "@/components/ui/custom-select";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { SettingsField } from "./SettingsField";
import {
    BANNER_PLACEMENT_OPTIONS,
    BANNER_TEMPLATES,
    BANNER_TYPE_CONFIG,
    BannerType,
    formatBannerScheduleSummary,
    isBannerScheduleInvalid,
    resolveBannerPlacement,
    resolveBannerType,
} from "@/lib/banner-config.helper";

export interface SystemBannerSectionProps {
    settings: Record<string, string>;
    onSettingsChange: (newSettings: Record<string, string>) => void;
}

const TYPE_OPTIONS: CustomSelectOption[] = Object.values(BANNER_TYPE_CONFIG).map((item) => ({
    value: item.value,
    label: item.label,
    sublabel: item.sublabel,
    dotClass: item.dotClass,
}));

const PLACEMENT_OPTIONS: CustomSelectOption[] = BANNER_PLACEMENT_OPTIONS.map((item) => ({
    value: item.value,
    label: item.label,
    sublabel: item.sublabel,
    dotClass: item.dotClass,
}));

const TEMPLATE_OPTIONS: CustomSelectOption[] = BANNER_TEMPLATES.map((tpl) => ({
    value: tpl.id,
    label: tpl.label,
    sublabel: tpl.sublabel,
    dotClass: tpl.dotClass,
}));

function BannerTypeIcon({ type, className }: { type: BannerType; className?: string }) {
    switch (type) {
        case "urgent":
            return <AlertOctagon className={className} />;
        case "warning":
            return <AlertTriangle className={className} />;
        case "success":
            return <CheckCircle2 className={className} />;
        default:
            return <Info className={className} />;
    }
}

export function SystemBannerSection({ settings, onSettingsChange }: SystemBannerSectionProps) {
    const [selectedTemplate, setSelectedTemplate] = useState("custom");

    const isBannerActive = settings.banner_active === "true";
    const bannerType = resolveBannerType(settings.banner_type);
    const bannerPlacement = resolveBannerPlacement(settings.banner_placement);
    const bannerTitle = settings.banner_title ?? "Aviso Institucional UGD";
    const startAt = settings.banner_start_at || "";
    const endAt = settings.banner_end_at || "";

    const typeMeta = BANNER_TYPE_CONFIG[bannerType];
    const placementMeta =
        BANNER_PLACEMENT_OPTIONS.find((p) => p.value === bannerPlacement) ||
        BANNER_PLACEMENT_OPTIONS[0];

    const isPublicPlacement = bannerPlacement === "both" || bannerPlacement === "login";
    const hasSchedule = Boolean(startAt || endAt);
    const scheduleInvalid = isBannerScheduleInvalid(startAt, endAt);
    const scheduleSummary = formatBannerScheduleSummary(startAt, endAt);

    const handleTemplateChange = (templateId: string) => {
        setSelectedTemplate(templateId);
        const tpl = BANNER_TEMPLATES.find((t) => t.id === templateId);
        if (!tpl || tpl.id === "custom") return;

        onSettingsChange({
            ...settings,
            banner_type: tpl.type || bannerType,
            banner_placement: tpl.placement || bannerPlacement,
            banner_title: tpl.title || bannerTitle,
            global_message: tpl.message || settings.global_message || "",
        });
    };

    const updateField = (key: string, value: string) => {
        if (selectedTemplate !== "custom" && (key === "banner_title" || key === "global_message")) {
            setSelectedTemplate("custom");
        }
        onSettingsChange({
            ...settings,
            [key]: value,
        });
    };

    const handleClearSchedule = () => {
        onSettingsChange({
            ...settings,
            banner_start_at: "",
            banner_end_at: "",
        });
    };

    return (
        <div>
            <SettingsSectionCard
                icon={Megaphone}
                title="Comunicados y Aviso Estudiantil"
                description="Redacta, clasifica y programa avisos institucionales para el portal web o difusión por correo."
                badge={
                    <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            isBannerActive
                                ? "bg-success-bg text-success border-success-border"
                                : "bg-surface-subtle text-muted-foreground border-border"
                        }`}
                    >
                        <span
                            className={`w-1.5 h-1.5 rounded-full ${
                                isBannerActive ? "bg-success-dot" : "bg-muted-subtle"
                            }`}
                        />
                        {isBannerActive ? "Banner Publicado" : "Banner Oculto"}
                    </span>
                }
            >
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                    {/* Columna izquierda: Configuración estructurada */}
                    <div className="xl:col-span-7 space-y-5">
                        {/* Visibilidad en Frontend */}
                        <div className="flex items-center justify-between gap-4 pb-5 border-b border-border-subtle">
                            <div className="min-w-0">
                                <span className="text-xs sm:text-sm font-semibold text-foreground block">
                                    Mostrar como Banner en Frontend
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {isBannerActive
                                        ? `Activo en: ${placementMeta.label}.`
                                        : "Desactivado en web. Cuando SMTP esté activo podrás enviarlo solo por correo."}
                                </span>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                <input
                                    type="checkbox"
                                    checked={isBannerActive}
                                    onChange={(e) =>
                                        updateField("banner_active", e.target.checked ? "true" : "false")
                                    }
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-surface-active peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-ring/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-card after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-card after:border-border-strong after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
                            </label>
                        </div>

                        {/* Plantilla rápida */}
                        <SettingsField
                            label="Plantilla Rápida"
                            meta={
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-subtle">
                                    <Sparkles className="w-3 h-3 text-gold" />
                                    Autocompletado
                                </span>
                            }
                        >
                            <CustomSelect
                                value={selectedTemplate}
                                onChange={handleTemplateChange}
                                options={TEMPLATE_OPTIONS}
                                placeholder="Seleccionar plantilla..."
                            />
                        </SettingsField>

                        {/* Clasificación y Ubicación */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <SettingsField label="Tipo de Comunicado">
                                <CustomSelect
                                    value={bannerType}
                                    onChange={(val) => updateField("banner_type", val)}
                                    options={TYPE_OPTIONS}
                                />
                            </SettingsField>

                            <SettingsField label="Ubicación en Frontend">
                                <CustomSelect
                                    value={bannerPlacement}
                                    onChange={(val) => updateField("banner_placement", val)}
                                    options={PLACEMENT_OPTIONS}
                                    disabled={!isBannerActive}
                                />
                            </SettingsField>
                        </div>

                        {/* Título */}
                        <SettingsField label="Título / Asunto del Comunicado">
                            <Input
                                value={bannerTitle}
                                onChange={(e) => updateField("banner_title", e.target.value)}
                                placeholder="Ej: Aviso Institucional UGD"
                                maxLength={90}
                                className="bg-card border-input rounded-xl text-xs sm:text-sm"
                            />
                        </SettingsField>

                        {/* Mensaje */}
                        <SettingsField
                            label="Contenido del Comunicado"
                            meta={
                                <span className="text-[11px] text-muted-foreground font-mono">
                                    {(settings.global_message || "").length} caracteres
                                </span>
                            }
                            helperText={
                                isBannerActive && isPublicPlacement
                                    ? "Este comunicado será visible en la pantalla de Login (acceso público): evita incluir información confidencial."
                                    : isBannerActive
                                    ? "Solo será visible para estudiantes autenticados dentro del portal."
                                    : "El banner web está desactivado; este contenido queda listo para futuras publicaciones o envíos por correo."
                            }
                        >
                            <textarea
                                value={settings.global_message || ""}
                                onChange={(e) => updateField("global_message", e.target.value)}
                                placeholder="Redacta un comunicado claro y breve para los estudiantes de doctorado..."
                                rows={4}
                                className="w-full bg-card border border-input rounded-xl p-3.5 text-xs sm:text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 resize-none placeholder:text-muted-subtle transition-all leading-relaxed"
                            />
                        </SettingsField>

                        {/* Programación de vigencia (fecha y rango horario) */}
                        <div className="pt-4 border-t border-border-subtle space-y-3.5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <CalendarClock className="w-4 h-4 text-primary shrink-0" />
                                    <span className="text-xs sm:text-sm font-semibold text-foreground">
                                        Vigencia Programada (Opcional)
                                    </span>
                                </div>
                                {hasSchedule && (
                                    <button
                                        type="button"
                                        onClick={handleClearSchedule}
                                        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                                    >
                                        <X className="w-3 h-3" />
                                        Limpiar fechas
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <SettingsField label="Inicio (Fecha y Hora)">
                                    <input
                                        type="datetime-local"
                                        value={startAt}
                                        onChange={(e) => updateField("banner_start_at", e.target.value)}
                                        className="w-full h-10 bg-card border border-input rounded-xl px-3 text-xs sm:text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 transition-all"
                                    />
                                </SettingsField>

                                <SettingsField label="Fin (Fecha y Hora)">
                                    <input
                                        type="datetime-local"
                                        value={endAt}
                                        min={startAt || undefined}
                                        onChange={(e) => updateField("banner_end_at", e.target.value)}
                                        className="w-full h-10 bg-card border border-input rounded-xl px-3 text-xs sm:text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 transition-all"
                                    />
                                </SettingsField>
                            </div>

                            {scheduleInvalid ? (
                                <p className="text-xs text-destructive font-medium">
                                    La fecha y hora de fin debe ser posterior a la de inicio.
                                </p>
                            ) : (
                                <p className="text-[11px] text-muted-foreground">
                                    {scheduleSummary} Deja ambos campos vacíos para mostrarlo sin límite de tiempo.
                                </p>
                            )}
                        </div>

                        {/* Difusión masiva por correo (independiente del banner web) */}
                        <div className="pt-4 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs sm:text-sm font-semibold text-foreground">
                                        Difusión por Correo Electrónico
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-surface-subtle text-muted-foreground border border-border">
                                        Próximamente
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Canal independiente del banner web: al integrar SMTP podrás enviar este comunicado únicamente por correo sin mostrarlo en el frontend.
                                </p>
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled
                                title="Requiere configuración previa del servicio SMTP"
                                className="w-full sm:w-auto shrink-0"
                            >
                                <Mail className="w-3.5 h-3.5" />
                                Enviar por Correo
                            </Button>
                        </div>
                    </div>

                    {/* Columna derecha: Vista Previa en Vivo */}
                    <div className="xl:col-span-5 xl:border-l xl:border-border-subtle xl:pl-8 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                {isBannerActive ? (
                                    <Eye className="w-3.5 h-3.5 text-primary" />
                                ) : (
                                    <EyeOff className="w-3.5 h-3.5 text-muted-subtle" />
                                )}
                                Vista Previa Web
                            </span>
                            <span className="text-[11px] text-muted-subtle">
                                {isBannerActive ? placementMeta.shortLabel : "Solo borrador / correo"}
                            </span>
                        </div>

                        <div
                            className={`p-4 rounded-xl border transition-all ${typeMeta.containerClass} ${
                                !isBannerActive ? "opacity-60" : ""
                            }`}
                        >
                            <div className="flex items-start gap-3">
                                <BannerTypeIcon
                                    type={bannerType}
                                    className={`w-4 h-4 shrink-0 mt-0.5 ${typeMeta.iconClass}`}
                                />
                                <div className="min-w-0 space-y-1">
                                    <span
                                        className={`text-[10px] font-bold uppercase tracking-wider block ${typeMeta.badgeClass}`}
                                    >
                                        {typeMeta.badgeLabel}
                                    </span>
                                    <p className="font-bold text-foreground text-xs sm:text-sm leading-snug break-words">
                                        {bannerTitle.trim() || "Aviso Institucional UGD"}
                                    </p>
                                    <p className="text-xs text-foreground-soft leading-relaxed break-words">
                                        {settings.global_message?.trim() || "Sin mensaje redactado aún."}
                                    </p>
                                    {hasSchedule && !scheduleInvalid && (
                                        <p className="text-[11px] text-muted-foreground pt-1 flex items-center gap-1.5">
                                            <CalendarClock className="w-3 h-3 shrink-0" />
                                            <span>{scheduleSummary}</span>
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <p className="text-[11px] text-muted-subtle leading-relaxed">
                            {isBannerActive
                                ? `Estilo "${typeMeta.label}" en ${placementMeta.label.toLowerCase()}. ${scheduleSummary}`
                                : "El banner no se mostrará en el frontend de usuarios mientras la visibilidad web esté desactivada."}
                        </p>
                    </div>
                </div>
            </SettingsSectionCard>
        </div>
    );
}
