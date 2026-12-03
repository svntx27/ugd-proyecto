"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SettingsNavItem {
    id: string;
    label: string;
    description: string;
    icon: LucideIcon;
    hasChanges?: boolean;
    badge?: string;
}

export interface SettingsNavProps {
    items: SettingsNavItem[];
    activeId: string;
    onSelect: (id: string) => void;
    systemStatus: string;
}

function getServiceStatusMeta(systemStatus: string) {
    if (systemStatus === "online") {
        return {
            statusWord: "activo",
            dotClass: "bg-success-dot animate-pulse",
            textClass: "text-success",
        };
    }
    if (systemStatus === "offline") {
        return {
            statusWord: "en mantenimiento",
            dotClass: "bg-warning-dot",
            textClass: "text-warning",
        };
    }
    return {
        statusWord: "en mantenimiento total",
        dotClass: "bg-destructive",
        textClass: "text-destructive",
    };
}

export function SettingsNav({ items, activeId, onSelect, systemStatus }: SettingsNavProps) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const activeItem = items.find((item) => item.id === activeId) || items[0];
    const ActiveIcon = activeItem?.icon;
    const statusMeta = getServiceStatusMeta(systemStatus);

    useEffect(() => {
        if (!mobileOpen) return;

        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setMobileOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setMobileOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [mobileOpen]);

    return (
        <>
            {/* Móvil y Tablet: Estado del servicio + Desplegable limpio de categorías */}
            <div ref={dropdownRef} className="relative w-full lg:hidden space-y-2.5">
                <div className="flex items-center gap-2 px-1 text-xs text-foreground-muted">
                    <span className={cn("w-2 h-2 rounded-full shrink-0", statusMeta.dotClass)} />
                    <span>
                        El servicio se encuentra{" "}
                        <strong className={cn("font-semibold", statusMeta.textClass)}>
                            {statusMeta.statusWord}
                        </strong>
                    </span>
                </div>

                <button
                    type="button"
                    aria-expanded={mobileOpen}
                    aria-haspopup="listbox"
                    onClick={() => setMobileOpen((prev) => !prev)}
                    className={cn(
                        "w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-card border text-left transition-all cursor-pointer",
                        mobileOpen
                            ? "border-primary ring-2 ring-primary/10"
                            : "border-border hover:border-border-strong"
                    )}
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        {ActiveIcon && <ActiveIcon className="w-4 h-4 text-primary shrink-0" />}
                        <span className="text-sm font-semibold text-foreground truncate">
                            {activeItem?.label}
                        </span>
                        {activeItem?.badge && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide bg-gold-light text-gold-text border border-gold-border shrink-0">
                                {activeItem.badge}
                            </span>
                        )}
                        {activeItem?.hasChanges && (
                            <span
                                title="Cambios sin guardar"
                                className="w-2 h-2 rounded-full bg-gold shrink-0"
                            />
                        )}
                    </div>

                    <ChevronDown
                        className={cn(
                            "w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200",
                            mobileOpen && "rotate-180 text-primary"
                        )}
                    />
                </button>

                {mobileOpen && (
                    <div
                        role="listbox"
                        aria-label="Seleccionar categoría de ajustes"
                        className="absolute left-0 right-0 mt-1.5 z-40 bg-popover border border-border rounded-xl p-1.5 shadow-lg space-y-0.5 animate-fade-in"
                    >
                        {items.map((item) => {
                            const Icon = item.icon;
                            const isActive = item.id === activeId;

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="option"
                                    aria-selected={isActive}
                                    onClick={() => {
                                        onSelect(item.id);
                                        setMobileOpen(false);
                                    }}
                                    className={cn(
                                        "w-full text-left flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg transition-colors cursor-pointer",
                                        isActive
                                            ? "bg-surface-subtle text-primary font-semibold"
                                            : "text-foreground-soft hover:bg-surface-subtle/70 hover:text-foreground"
                                    )}
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <Icon
                                            className={cn(
                                                "w-4 h-4 shrink-0",
                                                isActive ? "text-primary" : "text-muted-foreground"
                                            )}
                                        />
                                        <span className="text-xs sm:text-sm truncate">
                                            {item.label}
                                        </span>
                                        {item.badge && (
                                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide bg-gold-light text-gold-text border border-gold-border shrink-0">
                                                {item.badge}
                                            </span>
                                        )}
                                        {item.hasChanges && (
                                            <span
                                                title="Cambios sin guardar"
                                                className="w-2 h-2 rounded-full bg-gold shrink-0"
                                            />
                                        )}
                                    </div>

                                    {isActive && <Check className="w-4 h-4 text-primary shrink-0" />}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Escritorio: Navegación lateral flotante + indicador de estado del servicio */}
            <aside className="hidden lg:block lg:w-56 xl:w-60 shrink-0 lg:sticky lg:top-6 space-y-5">
                <nav aria-label="Secciones de ajustes" className="space-y-1">
                    {items.map((item) => {
                        const Icon = item.icon;
                        const isActive = item.id === activeId;

                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => onSelect(item.id)}
                                className={cn(
                                    "w-full text-left flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl transition-all cursor-pointer group",
                                    isActive
                                        ? "bg-card text-primary font-semibold shadow-2xs ring-1 ring-border"
                                        : "text-foreground-muted hover:text-foreground hover:bg-surface-hover/60 font-medium"
                                )}
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <Icon
                                        className={cn(
                                            "w-4 h-4 shrink-0 transition-colors",
                                            isActive
                                                ? "text-gold"
                                                : "text-muted-subtle group-hover:text-foreground-soft"
                                        )}
                                    />
                                    <span className="text-xs sm:text-[13px] truncate">
                                        {item.label}
                                    </span>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                    {item.badge && (
                                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide bg-gold-light text-gold-text border border-gold-border">
                                            {item.badge}
                                        </span>
                                    )}
                                    {item.hasChanges && (
                                        <span
                                            title="Cambios sin guardar"
                                            className="w-2 h-2 rounded-full bg-gold"
                                        />
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </nav>

                {/* Estado del servicio integrado en la columna de categorías */}
                <div className="pt-4 border-t border-border px-3 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-subtle block">
                        Estado de la plataforma
                    </span>
                    <p className="text-xs text-foreground-muted leading-relaxed flex items-start gap-2">
                        <span className={cn("w-2 h-2 rounded-full shrink-0 mt-1.5", statusMeta.dotClass)} />
                        <span>
                            El servicio se encuentra{" "}
                            <strong className={cn("font-semibold", statusMeta.textClass)}>
                                {statusMeta.statusWord}
                            </strong>
                        </span>
                    </p>
                </div>
            </aside>
        </>
    );
}
