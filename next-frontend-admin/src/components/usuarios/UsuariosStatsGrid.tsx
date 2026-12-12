"use client";

import React from "react";
import { GraduationCap, CheckCircle, Clock, XCircle } from "lucide-react";

export interface UsuariosStatsData {
    total: number;
    active: number;
    inactive: number;
    preRegistered: number;
}

interface UsuariosStatsGridProps {
    stats: UsuariosStatsData;
    selectedStatus?: string;
    onSelectStatus?: (status: string) => void;
}

export function UsuariosStatsGrid({
    stats,
    selectedStatus,
    onSelectStatus,
}: UsuariosStatsGridProps) {
    const items = [
        {
            key: "all",
            label: "Total Estudiantes",
            value: stats.total,
            sublabel: "doctorandos",
            sublabelClass: "text-muted-subtle",
            icon: GraduationCap,
            iconClass: "bg-surface-subtle text-primary",
            activeBg: "bg-surface-subtle/80",
            activeBar: "bg-primary",
        },
        {
            key: "active",
            label: "Cuentas Activas",
            value: stats.active,
            sublabel: "habilitadas",
            sublabelClass: "text-success",
            icon: CheckCircle,
            iconClass: "bg-success-bg text-success",
            activeBg: "bg-success-bg/40",
            activeBar: "bg-success-dot",
        },
        {
            key: "preregistered",
            label: "Pre-registrados",
            value: stats.preRegistered,
            sublabel: "por activar",
            sublabelClass: "text-warning",
            icon: Clock,
            iconClass: "bg-warning-bg text-warning",
            activeBg: "bg-warning-bg/45",
            activeBar: "bg-warning-dot",
        },
        {
            key: "inactive",
            label: "Inhabilitadas",
            value: stats.inactive,
            sublabel: "bloqueadas",
            sublabelClass: "text-destructive",
            icon: XCircle,
            iconClass: "bg-destructive-bg text-destructive",
            activeBg: "bg-destructive-bg/40",
            activeBar: "bg-destructive",
        },
    ];

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-border border-b border-border bg-card">
            {items.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedStatus === item.key;

                return (
                    <button
                        key={item.key}
                        type="button"
                        onClick={() => onSelectStatus?.(item.key)}
                        className={`relative text-left px-4 sm:px-5 py-3 flex items-center gap-3 transition-colors ${
                            onSelectStatus ? "cursor-pointer" : "cursor-default"
                        } ${isSelected ? item.activeBg : "hover:bg-surface-subtle/40"}`}
                    >
                        {isSelected && (
                            <span className={`absolute inset-x-0 bottom-0 h-0.5 ${item.activeBar}`} />
                        )}
                        <div className={`p-2 rounded-lg shrink-0 ${item.iconClass}`}>
                            <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
                                {item.label}
                            </p>
                            <p className="text-lg font-bold text-foreground font-mono leading-tight mt-0.5">
                                {item.value}{" "}
                                <span className={`text-[11px] font-sans font-normal hidden sm:inline ${item.sublabelClass}`}>
                                    {item.sublabel}
                                </span>
                            </p>
                        </div>
                    </button>
                );
            })}
        </div>
    );
}
