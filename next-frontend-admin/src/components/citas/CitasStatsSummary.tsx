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
        <div className="grid grid-cols-3 divide-x divide-border border-b border-border rounded-t-2xl overflow-hidden bg-card">
            <button
                type="button"
                onClick={() => onSelectStatus("all")}
                className={`relative text-left px-4 sm:px-5 py-3 transition-colors cursor-pointer ${
                    selectedStatus === "all"
                        ? "bg-surface-subtle/80"
                        : "hover:bg-surface-subtle/40"
                }`}
            >
                {selectedStatus === "all" && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" />
                )}
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
                        Total
                    </span>
                    <span className="text-[11px] font-medium text-muted-subtle hidden sm:inline">
                        Histórico
                    </span>
                </div>
                <p className="text-lg sm:text-xl font-bold text-foreground font-mono mt-0.5 leading-tight">
                    {stats.total}
                </p>
            </button>

            <button
                type="button"
                onClick={() => onSelectStatus("ACTIVE")}
                className={`relative text-left px-4 sm:px-5 py-3 transition-colors cursor-pointer ${
                    selectedStatus === "ACTIVE"
                        ? "bg-accent/45"
                        : "hover:bg-surface-subtle/40"
                }`}
            >
                {selectedStatus === "ACTIVE" && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" />
                )}
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                        <span className="truncate">Confirmadas</span>
                    </span>
                    <span className="text-[11px] font-medium text-primary/80 hidden sm:inline">
                        Vigentes
                    </span>
                </div>
                <p className="text-lg sm:text-xl font-bold text-foreground font-mono mt-0.5 leading-tight">
                    {stats.active}
                </p>
            </button>

            <button
                type="button"
                onClick={() => onSelectStatus("COMPLETED")}
                className={`relative text-left px-4 sm:px-5 py-3 transition-colors cursor-pointer ${
                    selectedStatus === "COMPLETED"
                        ? "bg-info-bg/60"
                        : "hover:bg-surface-subtle/40"
                }`}
            >
                {selectedStatus === "COMPLETED" && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-info-dot" />
                )}
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-info flex items-center gap-1.5 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-info-dot shrink-0" />
                        <span className="truncate">Finalizadas</span>
                    </span>
                    <span className="text-[11px] font-medium text-info/80 hidden sm:inline">
                        Concluidas
                    </span>
                </div>
                <p className="text-lg sm:text-xl font-bold text-foreground font-mono mt-0.5 leading-tight">
                    {stats.completed}
                </p>
            </button>
        </div>
    );
}
