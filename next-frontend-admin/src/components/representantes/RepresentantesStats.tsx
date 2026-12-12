"use client";

import React from "react";
import { UserCheck, ShieldCheck, Building2 } from "lucide-react";

export interface RepresentantesStatsData {
    total: number;
    active: number;
    inactive: number;
}

export interface RepresentantesStatsProps {
    stats: RepresentantesStatsData;
    defaultUbicacion: string;
}

export function RepresentantesStats({ stats, defaultUbicacion }: RepresentantesStatsProps) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border border-b border-border bg-card">
            <div className="px-4 sm:px-5 py-3 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-surface-subtle text-primary shrink-0">
                    <UserCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
                        Total en Directorio
                    </p>
                    <p className="text-lg font-bold text-foreground font-mono leading-tight mt-0.5">
                        {stats.total}{" "}
                        <span className="text-[11px] font-sans font-normal text-muted-subtle">representantes</span>
                    </p>
                </div>
            </div>

            <div className="px-4 sm:px-5 py-3 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-success-bg text-success shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
                        Atención Habilitada
                    </p>
                    <p className="text-lg font-bold text-foreground font-mono leading-tight mt-0.5">
                        {stats.active}{" "}
                        <span className="text-[11px] font-sans font-normal text-success">activos para citas</span>
                    </p>
                </div>
            </div>

            <div className="px-4 sm:px-5 py-3 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-surface-subtle text-foreground-soft shrink-0">
                    <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
                        Sede Institucional Única
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-foreground truncate mt-0.5" title={defaultUbicacion}>
                        {defaultUbicacion}
                    </p>
                </div>
            </div>
        </div>
    );
}
