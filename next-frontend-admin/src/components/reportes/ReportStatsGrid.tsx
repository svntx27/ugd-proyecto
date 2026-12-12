"use client";

import React from "react";
import { GraduationCap, Globe2, Building2, BookOpen } from "lucide-react";
import type { ReportStats } from "@/hooks/useDoctorandosReport";

export interface ReportStatsGridProps {
    stats: ReportStats;
    hasActiveFilters: boolean;
}

export function ReportStatsGrid({
    stats,
    hasActiveFilters,
}: ReportStatsGridProps) {
    const items = [
        {
            label: hasActiveFilters ? "Doctorandos Filtrados" : "Total Doctorandos",
            value: stats.total,
            sublabel: hasActiveFilters
                ? `de ${stats.totalGeneral} en padrón`
                : "en padrón oficial",
            icon: GraduationCap,
            iconClass: "bg-surface-subtle text-primary",
        },
        {
            label: "Países Destino",
            value: stats.paisesCount,
            sublabel: stats.paisesCount === 1 ? "país" : "países",
            icon: Globe2,
            iconClass: "bg-accent text-accent-foreground",
        },
        {
            label: "Universidades",
            value: stats.universidadesCount,
            sublabel: "instituciones destino",
            icon: Building2,
            iconClass: "bg-success-bg text-success",
        },
        {
            label: "Facultades UCE",
            value: stats.facultadesCount,
            sublabel: stats.facultadesCount === 1 ? "facultad" : "facultades",
            icon: BookOpen,
            iconClass: "bg-warning-bg text-warning",
        },
    ];

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-border border-b border-border rounded-t-2xl overflow-hidden bg-card">
            {items.map((item) => {
                const Icon = item.icon;
                return (
                    <div key={item.label} className="px-4 sm:px-5 py-3 flex items-center gap-3">
                        <div className={`p-2 rounded-lg shrink-0 ${item.iconClass}`}>
                            <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
                                {item.label}
                            </p>
                            <p className="text-lg font-bold text-foreground font-mono leading-tight mt-0.5">
                                {item.value}{" "}
                                <span className="text-[11px] font-sans font-normal text-muted-subtle hidden sm:inline">
                                    {item.sublabel}
                                </span>
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
