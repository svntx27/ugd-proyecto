"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import {
    BookOpen,
    Award,
    IdCard,
    CalendarCheck,
    ChevronDown,
    Check,
} from "lucide-react";
import { UserDetail } from "@/services/user.service";

export type UserDetailTabType = "expediente" | "devengamiento" | "filiacion" | "citas";

export interface UserDetailTabsNavProps {
    activeTab: UserDetailTabType;
    onSelectTab: (tab: UserDetailTabType) => void;
    isDoctorando: boolean;
    user: UserDetail;
    totalUserAppointments: number;
}

export function UserDetailTabsNav({
    activeTab,
    onSelectTab,
    isDoctorando,
    user,
    totalUserAppointments,
}: UserDetailTabsNavProps) {
    const [isOpenMobile, setIsOpenMobile] = useState(false);
    const mobileDropdownRef = useRef<HTMLDivElement>(null);

    // Cerrar al hacer clic fuera o presionar Escape
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (mobileDropdownRef.current && !mobileDropdownRef.current.contains(event.target as Node)) {
                setIsOpenMobile(false);
            }
        }
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpenMobile(false);
            }
        }
        if (isOpenMobile) {
            document.addEventListener("mousedown", handleClickOutside);
            document.addEventListener("keydown", handleKeyDown);
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpenMobile]);

    // Lista estructurada de pestañas en el orden oficial
    const tabsList = useMemo(() => {
        const list: Array<{
            id: UserDetailTabType;
            label: string;
            icon: React.ComponentType<{ className?: string }>;
            badge?: string;
            badgeClass?: string;
        }> = [];

        list.push({
            id: "filiacion",
            label: "Filiación & Datos Personales",
            icon: IdCard,
        });

        if (isDoctorando) {
            list.push({
                id: "devengamiento",
                label: "Devengamiento & Adendas",
                icon: Award,
                badge: user.expedientes?.[0]?.devengamiento?.estado
                    ? user.expedientes[0].devengamiento.estado.replace(/_/g, " ")
                    : undefined,
                badgeClass: "bg-success-bg text-success border-success-border",
            });
            list.push({
                id: "expediente",
                label: "Expediente & Tesis",
                icon: BookOpen,
                badge: user.expedientes?.[0]?.estado ? user.expedientes[0].estado.replace(/_/g, " ") : undefined,
                badgeClass: "bg-accent text-accent-foreground border-border",
            });
        }

        list.push({
            id: "citas",
            label: "Citas & Seguridad",
            icon: CalendarCheck,
            badge: totalUserAppointments > 0 ? String(totalUserAppointments) : undefined,
            badgeClass: "bg-accent text-accent-foreground border-border",
        });

        return list;
    }, [isDoctorando, user, totalUserAppointments]);

    const currentTabInfo = tabsList.find((t) => t.id === activeTab) || tabsList[0];
    const CurrentTabIcon = currentTabInfo.icon;

    return (
        <div className="border-b border-border bg-surface-subtle/35">
            {/* MÓVIL (< sm): Selector desplegable integrado */}
            <div ref={mobileDropdownRef} className="block sm:hidden relative w-full px-4 py-2.5">
                <button
                    type="button"
                    onClick={() => setIsOpenMobile((prev) => !prev)}
                    aria-haspopup="listbox"
                    aria-expanded={isOpenMobile}
                    className={`w-full flex items-center justify-between gap-3 bg-card border rounded-xl px-3 py-2 transition-all cursor-pointer ${
                        isOpenMobile
                            ? "border-primary ring-2 ring-primary/10"
                            : "border-border hover:border-border-strong"
                    }`}
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <CurrentTabIcon className="w-4 h-4 text-primary shrink-0" />
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-bold text-foreground truncate">
                                {currentTabInfo.label}
                            </span>
                            {currentTabInfo.badge && (
                                <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-semibold border shrink-0 ${currentTabInfo.badgeClass}`}>
                                    {currentTabInfo.badge}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-mono font-semibold text-muted-foreground">
                            {tabsList.findIndex((t) => t.id === activeTab) + 1}/{tabsList.length}
                        </span>
                        <ChevronDown
                            className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${
                                isOpenMobile ? "rotate-180 text-primary" : ""
                            }`}
                        />
                    </div>
                </button>

                {isOpenMobile && (
                    <div className="absolute left-4 right-4 top-full mt-1 z-40 rounded-xl bg-card border border-border shadow-xl p-1.5 animate-in fade-in zoom-in-95 duration-150 space-y-0.5">
                        {tabsList.map((tab) => {
                            const TabIcon = tab.icon;
                            const isSelected = tab.id === activeTab;

                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => {
                                        onSelectTab(tab.id);
                                        setIsOpenMobile(false);
                                    }}
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                        isSelected
                                            ? "bg-primary text-white"
                                            : "text-foreground-soft hover:text-foreground hover:bg-surface-hover"
                                    }`}
                                >
                                    <div className="flex items-center gap-2 min-w-0">
                                        <TabIcon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-gold" : "text-primary"}`} />
                                        <span className="truncate">{tab.label}</span>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                        {tab.badge && (
                                            <span
                                                className={`text-[10px] px-1.5 py-0.2 rounded-md font-semibold ${
                                                    isSelected
                                                        ? "bg-white/20 text-white"
                                                        : `border ${tab.badgeClass}`
                                                }`}
                                            >
                                                {tab.badge}
                                            </span>
                                        )}
                                        {isSelected && <Check className="w-3.5 h-3.5 text-gold shrink-0" />}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* TABLET Y ESCRITORIO (sm en adelante): Pestañas integradas con indicador inferior */}
            <nav
                className="hidden sm:flex items-center gap-1 px-4 sm:px-6 overflow-x-auto no-scrollbar"
                role="tablist"
                aria-label="Secciones de la ficha del estudiante"
            >
                {tabsList.map((tab) => {
                    const TabIcon = tab.icon;
                    const isSelected = tab.id === activeTab;

                    return (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            onClick={() => onSelectTab(tab.id)}
                            className={`relative flex items-center gap-2 px-3.5 py-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border-b-2 -mb-px ${
                                isSelected
                                    ? "border-primary text-primary"
                                    : "border-transparent text-foreground-muted hover:text-foreground"
                            }`}
                        >
                            <TabIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{tab.label}</span>
                            {tab.badge && (
                                <span
                                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold border ${tab.badgeClass}`}
                                >
                                    {tab.badge}
                                </span>
                            )}
                        </button>
                    );
                })}
            </nav>
        </div>
    );
}
