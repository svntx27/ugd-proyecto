"use client";

import React from "react";

export interface CitasSummaryData {
    total: number;
    active: number;
    completed: number;
}

export interface CitasStatsSummaryProps {
    stats: CitasSummaryData;
    selectedStatus: string;
    onSelectStatus: (status: string) => void;
}

export function CitasStatsSummary({
    stats,
    selectedStatus,
    onSelectStatus,
}: CitasStatsSummaryProps) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
                type="button"
                onClick={() => onSelectStatus("all")}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    selectedStatus === "all"
                        ? "bg-card border-primary ring-1 ring-primary/25 shadow-xs"
                        : "bg-card border-border hover:border-border-strong"
                }`}
            >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    Total Registradas
                </span>
                <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-bold text-foreground">{stats.total}</span>
                    <span className="text-[11px] font-medium text-foreground-muted">Histórico</span>
                </div>
            </button>

            <button
                type="button"
                onClick={() => onSelectStatus("ACTIVE")}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    selectedStatus === "ACTIVE"
                        ? "bg-accent/40 border-primary ring-1 ring-primary/25 shadow-xs"
                        : "bg-card border-border hover:border-border-strong"
                }`}
            >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    Confirmadas
                </span>
                <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-bold text-foreground">{stats.active}</span>
                    <span className="text-[11px] font-medium text-primary">Vigentes</span>
                </div>
            </button>

            <button
                type="button"
                onClick={() => onSelectStatus("COMPLETED")}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    selectedStatus === "COMPLETED"
                        ? "bg-info-bg/60 border-info-dot ring-1 ring-info-dot/30 shadow-xs"
                        : "bg-card border-border hover:border-border-strong"
                }`}
            >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-info flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-info-dot" />
                    Finalizadas
                </span>
                <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-bold text-foreground">{stats.completed}</span>
                    <span className="text-[11px] font-medium text-info">Concluidas</span>
                </div>
            </button>
        </div>
    );
}
