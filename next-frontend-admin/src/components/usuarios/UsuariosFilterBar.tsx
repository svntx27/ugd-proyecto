"use client";

import React from "react";
import { Search } from "lucide-react";

export interface UsuariosFilterBarProps {
    search: string;
    onSearchChange: (val: string) => void;
    statusFilter: string;
    onStatusChange: (val: string) => void;
}

export function UsuariosFilterBar({
    search,
    onSearchChange,
    statusFilter,
    onStatusChange,
}: UsuariosFilterBarProps) {
    return (
        <div className="px-4 py-3 border-b border-border bg-card flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-muted-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                    type="text"
                    placeholder="Buscar por nombre, correo institucional o cédula..."
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="w-full h-9 pl-9 pr-4 bg-surface-subtle/60 border border-border rounded-xl text-xs text-foreground placeholder-muted-subtle focus:outline-none focus:border-primary focus:bg-card transition-all font-medium"
                />
            </div>

            {/* Status Filter Buttons */}
            <div className="w-full lg:w-auto overflow-x-auto scrollbar-none bg-surface-subtle p-1 rounded-xl border border-border-subtle max-w-full shrink-0">
                <div className="flex items-center gap-1 min-w-max sm:min-w-0">
                    <button
                        type="button"
                        onClick={() => onStatusChange("all")}
                        className={`px-2.5 sm:px-3 py-1 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 text-center flex-1 sm:flex-initial ${
                            statusFilter === "all"
                                ? "bg-card text-foreground shadow-2xs font-semibold"
                                : "text-foreground-muted hover:text-foreground font-medium"
                        }`}
                    >
                        Todos
                    </button>
                    <button
                        type="button"
                        onClick={() => onStatusChange("active")}
                        className={`px-2.5 sm:px-3 py-1 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 text-center flex-1 sm:flex-initial ${
                            statusFilter === "active"
                                ? "bg-card text-success shadow-2xs font-semibold"
                                : "text-foreground-muted hover:text-success font-medium"
                        }`}
                    >
                        Activos
                    </button>
                    <button
                        type="button"
                        onClick={() => onStatusChange("preregistered")}
                        className={`px-2.5 sm:px-3 py-1 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 text-center flex-1 sm:flex-initial ${
                            statusFilter === "preregistered"
                                ? "bg-card text-warning shadow-2xs font-semibold"
                                : "text-foreground-muted hover:text-warning font-medium"
                        }`}
                    >
                        Pre-registrados
                    </button>
                    <button
                        type="button"
                        onClick={() => onStatusChange("inactive")}
                        className={`px-2.5 sm:px-3 py-1 text-xs rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 text-center flex-1 sm:flex-initial ${
                            statusFilter === "inactive"
                                ? "bg-card text-destructive shadow-2xs font-semibold"
                                : "text-foreground-muted hover:text-destructive font-medium"
                        }`}
                    >
                        Inhabilitados
                    </button>
                </div>
            </div>
        </div>
    );
}
