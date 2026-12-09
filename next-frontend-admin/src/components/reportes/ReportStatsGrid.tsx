"use client";

import React from "react";
import { GraduationCap, Globe2, Building2, BookOpen } from "lucide-react";
import { StatMetricCard } from "@/components/common/StatMetricCard";
import type { ReportStats } from "@/hooks/useDoctorandosReport";

export interface ReportStatsGridProps {
    stats: ReportStats;
    hasActiveFilters: boolean;
}

export function ReportStatsGrid({
    stats,
    hasActiveFilters,
}: ReportStatsGridProps) {
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatMetricCard
                icon={GraduationCap}
                label={hasActiveFilters ? "Doctorandos Filtrados" : "Total Doctorandos"}
                value={stats.total}
                sublabel={
                    hasActiveFilters ? `de ${stats.totalGeneral} en padrón` : "en padrón oficial"
                }
                iconContainerClassName="p-2 sm:p-2.5 rounded-xl bg-surface-subtle text-primary border border-border shrink-0"
            />

            <StatMetricCard
                icon={Globe2}
                label="Países Destino"
                value={stats.paisesCount}
                sublabel={stats.paisesCount === 1 ? "país" : "países"}
                iconContainerClassName="p-2 sm:p-2.5 rounded-xl bg-accent text-accent-foreground border border-border-strong shrink-0"
            />

            <StatMetricCard
                icon={Building2}
                label="Universidades"
                value={stats.universidadesCount}
                sublabel="instituciones destino"
                iconContainerClassName="p-2 sm:p-2.5 rounded-xl bg-success-bg text-success border border-success-border shrink-0"
            />

            <StatMetricCard
                icon={BookOpen}
                label="Facultades UCE"
                value={stats.facultadesCount}
                sublabel={stats.facultadesCount === 1 ? "facultad" : "facultades"}
                iconContainerClassName="p-2 sm:p-2.5 rounded-xl bg-warning-bg text-warning border border-warning-border shrink-0"
            />
        </div>
    );
}
