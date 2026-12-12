"use client";

import React from "react";
import { Search } from "lucide-react";

export interface RepresentantesFilterBarProps {
    searchQuery: string;
    onSearchChange: (query: string) => void;
    statusFilter: "all" | "active" | "inactive";
    onStatusChange: (status: "all" | "active" | "inactive") => void;
    totalCount: number;
    activeCount: number;
    inactiveCount: number;
}

export function RepresentantesFilterBar({
    searchQuery,
    onSearchChange,
    statusFilter,
    onStatusChange,
    totalCount,
    activeCount,
    inactiveCount,
}: RepresentantesFilterBarProps) {
    return (
        <div className="px-4 py-3 border-b border-border bg-card flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-muted-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                    type="text"
                    placeholder="Buscar por nombre, correo institucional o cargo..."
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="w-full h-9 pl-9 pr-4 bg-surface-subtle/60 border border-border rounded-xl text-xs text-foreground placeholder-muted-subtle focus:outline-none focus:border-primary focus:bg-card transition-all font-medium"
                />
            </div>

            <div className="flex items-center gap-1 bg-surface-subtle p-1 rounded-xl shrink-0 overflow-x-auto border border-border-subtle">
                <button
                    type="button"
                    onClick={() => onStatusChange("all")}
                    className={`flex-1 sm:flex-initial px-3 py-1 text-xs rounded-lg transition-all text-center whitespace-nowrap cursor-pointer ${
                        statusFilter === "all"
                            ? "bg-card text-foreground shadow-2xs font-semibold"
                            : "text-foreground-muted hover:text-foreground font-medium"
                    }`}
                >
                    Todos ({totalCount})
                </button>
                <button
                    type="button"
                    onClick={() => onStatusChange("active")}
                    className={`flex-1 sm:flex-initial px-3 py-1 text-xs rounded-lg transition-all text-center whitespace-nowrap cursor-pointer ${
                        statusFilter === "active"
                            ? "bg-card text-success shadow-2xs font-semibold"
                            : "text-foreground-muted hover:text-success font-medium"
                    }`}
                >
                    Activos ({activeCount})
                </button>
                <button
                    type="button"
                    onClick={() => onStatusChange("inactive")}
                    className={`flex-1 sm:flex-initial px-3 py-1 text-xs rounded-lg transition-all text-center whitespace-nowrap cursor-pointer ${
                        statusFilter === "inactive"
                            ? "bg-card text-destructive-text shadow-2xs font-semibold"
                            : "text-foreground-muted hover:text-destructive-text font-medium"
                    }`}
                >
                    Pausados ({inactiveCount})
                </button>
            </div>
        </div>
    );
}
