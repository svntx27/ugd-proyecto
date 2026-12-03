"use client";

import React from "react";
import { Power, Clock, CalendarDays } from "lucide-react";
import { CustomSelect, CustomSelectOption } from "@/components/ui/custom-select";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { SettingsField } from "./SettingsField";
import { cn } from "@/lib/utils";

export interface HorariosConfigSectionProps {
    settings: Record<string, string>;
    onSettingsChange: (newSettings: Record<string, string>) => void;
    isDeveloper: boolean;
    startHourOptions: CustomSelectOption[];
    endHourOptions: CustomSelectOption[];
    slotIntervalOptions: CustomSelectOption[];
    maxAdvanceDaysOptions: CustomSelectOption[];
    maxTurnsPerDayOptions: CustomSelectOption[];
}

export function HorariosConfigSection({
    settings,
    onSettingsChange,
    isDeveloper,
    startHourOptions,
    endHourOptions,
    slotIntervalOptions,
    maxAdvanceDaysOptions,
    maxTurnsPerDayOptions,
}: HorariosConfigSectionProps) {
    const isSystemOnline = settings.system_status === "online";
    const isSystemOffline = settings.system_status === "offline";
    const isSystemLockdown = settings.system_status === "lockdown";

    const statusIconTone = isSystemLockdown
        ? "destructive"
        : isSystemOffline
        ? "warning"
        : "success";

    return (
        <div className="divide-y divide-border-subtle">
            {/* Bloque 1: Estado Operativo de la Plataforma */}
            <SettingsSectionCard
                icon={Power}
                iconTone={statusIconTone}
                title="Estado de la Plataforma UGD"
                description="Controla el acceso al agendamiento de turnos y la disponibilidad general del sistema."
            >
                <div
                    className={cn(
                        "grid grid-cols-1 gap-3",
                        isDeveloper ? "md:grid-cols-3" : "md:grid-cols-2"
                    )}
                >
                    {/* Opción En Línea */}
                    <button
                        type="button"
                        onClick={() => onSettingsChange({ ...settings, system_status: "online" })}
                        className={cn(
                            "p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 cursor-pointer",
                            isSystemOnline
                                ? "bg-success-bg/70 border-success ring-1 ring-success/20"
                                : "bg-card border-border hover:border-border-strong hover:bg-surface-subtle/40"
                        )}
                    >
                        <div className="flex items-center gap-2.5">
                            <span
                                className={cn(
                                    "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors",
                                    isSystemOnline ? "border-success bg-success" : "border-muted-subtle bg-card"
                                )}
                            >
                                {isSystemOnline && <span className="w-1.5 h-1.5 rounded-full bg-card" />}
                            </span>
                            <span className="text-xs sm:text-sm font-bold text-foreground">
                                Servicio Activo
                            </span>
                        </div>
                        <p className="text-xs text-foreground-muted leading-relaxed">
                            Plataforma operativa. Los estudiantes agendan turnos presenciales con normalidad.
                        </p>
                    </button>

                    {/* Opción Mantenimiento */}
                    <button
                        type="button"
                        onClick={() => onSettingsChange({ ...settings, system_status: "offline" })}
                        className={cn(
                            "p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 cursor-pointer",
                            isSystemOffline
                                ? "bg-warning-bg/70 border-warning ring-1 ring-warning/20"
                                : "bg-card border-border hover:border-border-strong hover:bg-surface-subtle/40"
                        )}
                    >
                        <div className="flex items-center gap-2.5">
                            <span
                                className={cn(
                                    "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors",
                                    isSystemOffline ? "border-warning bg-warning" : "border-muted-subtle bg-card"
                                )}
                            >
                                {isSystemOffline && <span className="w-1.5 h-1.5 rounded-full bg-card" />}
                            </span>
                            <span className="text-xs sm:text-sm font-bold text-foreground">
                                Modo Mantenimiento
                            </span>
                        </div>
                        <p className="text-xs text-foreground-muted leading-relaxed">
                            Pausa el agendamiento estudiantil manteniendo activo el panel administrativo.
                        </p>
                    </button>

                    {/* Opción 3: Exclusiva para Desarrollador */}
                    {isDeveloper && (
                        <button
                            type="button"
                            onClick={() => onSettingsChange({ ...settings, system_status: "lockdown" })}
                            className={cn(
                                "p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 cursor-pointer",
                                isSystemLockdown
                                    ? "bg-destructive-bg/70 border-destructive ring-1 ring-destructive/20"
                                    : "bg-card border-border hover:border-border-strong hover:bg-surface-subtle/40"
                            )}
                        >
                            <div className="flex items-center gap-2.5">
                                <span
                                    className={cn(
                                        "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors",
                                        isSystemLockdown ? "border-destructive bg-destructive" : "border-muted-subtle bg-card"
                                    )}
                                >
                                    {isSystemLockdown && <span className="w-1.5 h-1.5 rounded-full bg-card" />}
                                </span>
                                <span className="text-xs sm:text-sm font-bold text-foreground">
                                    Mantenimiento Total
                                </span>
                            </div>
                            <p className="text-xs text-foreground-muted leading-relaxed">
                                Bloquea todo acceso y cierra sesiones activas para tareas técnicas críticas.
                            </p>
                        </button>
                    )}
                </div>
            </SettingsSectionCard>

            {/* Bloque 2: Horarios de Atención e Intervalos */}
            <SettingsSectionCard
                icon={Clock}
                title="Jornada de Atención e Intervalos"
                description="Define el rango horario y la duración estándar de cada turno presencial."
            >
                <div className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                        <SettingsField label="Hora Apertura">
                            <CustomSelect
                                value={settings.start_hour || "08:00"}
                                onChange={(val) => onSettingsChange({ ...settings, start_hour: val })}
                                options={startHourOptions}
                                placeholder="Hora de apertura..."
                            />
                        </SettingsField>

                        <SettingsField label="Hora Cierre">
                            <CustomSelect
                                value={settings.end_hour || "16:00"}
                                onChange={(val) => onSettingsChange({ ...settings, end_hour: val })}
                                options={endHourOptions}
                                placeholder="Hora de cierre..."
                            />
                        </SettingsField>

                        <SettingsField label="Duración de Turno" className="sm:col-span-2 xl:col-span-1">
                            <CustomSelect
                                value={settings.slot_interval || "30"}
                                onChange={(val) => onSettingsChange({ ...settings, slot_interval: val })}
                                options={slotIntervalOptions}
                                placeholder="Intervalo de cita..."
                            />
                        </SettingsField>
                    </div>

                    <p className="text-xs text-muted-foreground flex items-center gap-2 pt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                        <span>
                            Jornada activa de{" "}
                            <strong className="text-foreground">{settings.start_hour || "08:00"}</strong> a{" "}
                            <strong className="text-foreground">{settings.end_hour || "16:00"}</strong> con
                            intervalos de{" "}
                            <strong className="text-foreground">{settings.slot_interval || "30"} minutos</strong>.
                        </span>
                    </p>
                </div>
            </SettingsSectionCard>

            {/* Bloque 3: Rango de Agendamiento y Límites de Turno */}
            <SettingsSectionCard
                icon={CalendarDays}
                title="Reglas de Reserva y Anticipación"
                description="Límites de días futuros habilitados y cantidad máxima de citas permitidas por estudiante."
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <SettingsField
                        label="Ventana Máxima de Anticipación"
                        helperText="Días hábiles abiertos en el calendario para reservar."
                    >
                        <CustomSelect
                            value={settings.max_advance_days || "4"}
                            onChange={(val) => onSettingsChange({ ...settings, max_advance_days: val })}
                            options={maxAdvanceDaysOptions}
                            placeholder="Anticipación de reserva..."
                        />
                    </SettingsField>

                    <SettingsField
                        label="Límite Diario por Estudiante"
                        helperText="Citas máximas que un mismo estudiante puede tener por fecha."
                    >
                        <CustomSelect
                            value={settings.max_turns_per_day || "4"}
                            onChange={(val) => onSettingsChange({ ...settings, max_turns_per_day: val })}
                            options={maxTurnsPerDayOptions}
                            placeholder="Límite de turnos..."
                        />
                    </SettingsField>
                </div>
            </SettingsSectionCard>
        </div>
    );
}
