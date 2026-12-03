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

    // Lista estructurada de pestañas
    const tabsList = useMemo(() => {
        const list: Array<{
            id: UserDetailTabType;
            label: string;
            icon: React.ComponentType<{ className?: string }>;
            badge?: string;
            badgeClass?: string;
        }> = [];

        if (isDoctorando) {
            list.push({
                id: "expediente",
                label: "Expediente & Tesis",
                icon: BookOpen,
                badge: user.expedientes?.[0]?.estado ? user.expedientes[0].estado.replace(/_/g, " ") : undefined,
                badgeClass: "bg-accent text-accent-foreground border-border",
            });
            list.push({
                id: "devengamiento",
                label: "Devengamiento & Adendas",
                icon: Award,
                badge: user.expedientes?.[0]?.devengamiento?.estado
                    ? user.expedientes[0].devengamiento.estado.replace(/_/g, " ")
                    : undefined,
                badgeClass: "bg-success-bg text-success border-success-border",
            });
        }

        list.push({
            id: "filiacion",
            label: "Filiación & Datos Personales",
            icon: IdCard,
        });

        list.push({
            id: "citas",
            label: "Citas & Seguridad",
            icon: CalendarCheck,
            badge: totalUserAppointments > 0 ? `${totalUserAppointments} ${totalUserAppointments === 1 ? "cita" : "citas"}` : undefined,
            badgeClass: "bg-accent text-accent-foreground border-border",
        });

        return list;
    }, [isDoctorando, user, totalUserAppointments]);

    const currentTabInfo = tabsList.find((t) => t.id === activeTab) || tabsList[0];
    const CurrentTabIcon = currentTabInfo.icon;

    return (
        <div className="space-y-2">
            {/* 3.A MÓVIL (< sm): Selector desplegable personalizado con diseño institucional UCE */}
            <div ref={mobileDropdownRef} className="block sm:hidden relative w-full">
                <button
                    type="button"
                    onClick={() => setIsOpenMobile((prev) => !prev)}
                    aria-haspopup="listbox"
                    aria-expanded={isOpenMobile}
                    className={`w-full flex items-center justify-between gap-3 bg-card border rounded-2xl p-3 transition-all shadow-xs cursor-pointer ${
                        isOpenMobile
                            ? "border-primary ring-2 ring-primary/10"
                            : "border-border hover:border-border-strong hover:bg-surface-subtle"
                    }`}
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-2 rounded-xl bg-accent text-primary border border-border-strong shrink-0">
                            <CurrentTabIcon className="w-4 h-4" />
                        </div>
                        <div className="text-left min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-foreground truncate">
                                    {currentTabInfo.label}
                                </span>
                                {currentTabInfo.badge && (
                                    <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold border ${currentTabInfo.badgeClass}`}>
                                        {currentTabInfo.badge}
                                    </span>
                                )}
                            </div>
                            <span className="text-[10px] text-muted-foreground block truncate">
                                Toca para cambiar de sección
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-semibold text-muted-foreground bg-surface-subtle px-2 py-1 rounded-lg border border-border">
                            {tabsList.findIndex((t) => t.id === activeTab) + 1}/{tabsList.length}
                        </span>
                        <ChevronDown
                            className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${
                                isOpenMobile ? "rotate-180 text-primary" : ""
                            }`}
                        />
                    </div>
                </button>

                {/* Menú desplegable flotante personalizado */}
                {isOpenMobile && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-2xl bg-card border border-border shadow-xl p-1.5 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 space-y-1">
                        <div className="px-3 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-b border-border-subtle flex items-center justify-between">
                            <span>Secciones del Expediente</span>
                            <span className="font-normal text-[9px] text-muted-subtle">{tabsList.length} disponibles</span>
                        </div>

                        <div className="space-y-1 pt-1">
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
                                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                            isSelected
                                                ? "bg-primary text-white shadow-xs font-bold"
                                                : "text-foreground-soft hover:text-foreground hover:bg-surface-hover"
                                        }`}
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <TabIcon className={`w-4 h-4 shrink-0 ${isSelected ? "text-gold" : "text-primary"}`} />
                                            <span className="truncate">{tab.label}</span>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            {tab.badge && (
                                                <span
                                                    className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                                                        isSelected
                                                            ? "bg-white/20 text-white border border-white/20"
                                                            : tab.badgeClass
                                                    }`}
                                                >
                                                    {tab.badge}
                                                </span>
                                            )}
                                            {isSelected && <Check className="w-4 h-4 text-gold shrink-0" />}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* 3.B TABLET (sm hasta < lg): Cuadrícula de dos columnas */}
            <div className="hidden sm:grid lg:hidden grid-cols-2 gap-2.5 w-full">
                {isDoctorando && (
                    <button
                        type="button"
                        onClick={() => onSelectTab("expediente")}
                        className={`flex items-center justify-between w-full px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                            activeTab === "expediente"
                                ? "bg-primary text-white shadow-2xs"
                                : "bg-card hover:bg-surface-subtle text-foreground-soft border border-border"
                        }`}
                    >
                        <div className="flex items-center gap-2 truncate">
                            <BookOpen className="w-4 h-4 shrink-0" />
                            <span className="truncate">Expediente & Tesis</span>
                        </div>
                        {user.expedientes && user.expedientes.length > 0 && (
                            <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ml-1.5 ${
                                    activeTab === "expediente" ? "bg-white/20 text-white" : "bg-accent text-accent-foreground"
                                }`}
                            >
                                {user.expedientes[0].estado.replace(/_/g, " ")}
                            </span>
                        )}
                    </button>
                )}

                {isDoctorando && (
                    <button
                        type="button"
                        onClick={() => onSelectTab("devengamiento")}
                        className={`flex items-center justify-between w-full px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                            activeTab === "devengamiento"
                                ? "bg-primary text-white shadow-2xs"
                                : "bg-card hover:bg-surface-subtle text-foreground-soft border border-border"
                        }`}
                    >
                        <div className="flex items-center gap-2 truncate">
                            <Award className="w-4 h-4 shrink-0" />
                            <span className="truncate">Devengamiento & Adendas</span>
                        </div>
                        {user.expedientes?.[0]?.devengamiento && (
                            <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ml-1.5 ${
                                    activeTab === "devengamiento"
                                        ? "bg-white/20 text-white"
                                        : "bg-success-bg text-success border border-success-border"
                                }`}
                            >
                                {user.expedientes[0].devengamiento.estado.replace(/_/g, " ")}
                            </span>
                        )}
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => onSelectTab("filiacion")}
                    className={`flex items-center justify-between w-full px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                        activeTab === "filiacion"
                            ? "bg-primary text-white shadow-2xs"
                            : "bg-card hover:bg-surface-subtle text-foreground-soft border border-border"
                    }`}
                >
                    <div className="flex items-center gap-2 truncate">
                        <IdCard className="w-4 h-4 shrink-0" />
                        <span className="truncate">Filiación & Datos Personales</span>
                    </div>
                </button>

                <button
                    type="button"
                    onClick={() => onSelectTab("citas")}
                    className={`flex items-center justify-between w-full px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                        activeTab === "citas"
                            ? "bg-primary text-white shadow-2xs"
                            : "bg-card hover:bg-surface-subtle text-foreground-soft border border-border"
                    }`}
                >
                    <div className="flex items-center gap-2 truncate">
                        <CalendarCheck className="w-4 h-4 shrink-0" />
                        <span className="truncate">Citas & Seguridad</span>
                    </div>
                    {totalUserAppointments > 0 && (
                        <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ml-1.5 ${
                                activeTab === "citas" ? "bg-white/20 text-white" : "bg-accent text-accent-foreground"
                            }`}
                        >
                            {totalUserAppointments}
                        </span>
                    )}
                </button>
            </div>

            {/* 3.C ESCRITORIO (lg en adelante): Fila única original intacta */}
            <div className="hidden lg:flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {isDoctorando && (
                    <button
                        type="button"
                        onClick={() => onSelectTab("expediente")}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                            activeTab === "expediente"
                                ? "bg-primary text-white shadow-2xs"
                                : "bg-card hover:bg-surface-subtle text-foreground-soft border border-border"
                        }`}
                    >
                        <BookOpen className="w-4 h-4" />
                        <span>Expediente & Tesis</span>
                        {user.expedientes && user.expedientes.length > 0 && (
                            <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                    activeTab === "expediente" ? "bg-white/20 text-white" : "bg-accent text-accent-foreground"
                                }`}
                            >
                                {user.expedientes[0].estado.replace(/_/g, " ")}
                            </span>
                        )}
                    </button>
                )}

                {isDoctorando && (
                    <button
                        type="button"
                        onClick={() => onSelectTab("devengamiento")}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                            activeTab === "devengamiento"
                                ? "bg-primary text-white shadow-2xs"
                                : "bg-card hover:bg-surface-subtle text-foreground-soft border border-border"
                        }`}
                    >
                        <Award className="w-4 h-4" />
                        <span>Devengamiento & Adendas</span>
                        {user.expedientes?.[0]?.devengamiento && (
                            <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                    activeTab === "devengamiento"
                                        ? "bg-white/20 text-white"
                                        : "bg-success-bg text-success border border-success-border"
                                }`}
                            >
                                {user.expedientes[0].devengamiento.estado.replace(/_/g, " ")}
                            </span>
                        )}
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => onSelectTab("filiacion")}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        activeTab === "filiacion"
                            ? "bg-primary text-white shadow-2xs"
                            : "bg-card hover:bg-surface-subtle text-foreground-soft border border-border"
                    }`}
                >
                    <IdCard className="w-4 h-4" />
                    <span>Filiación & Datos Personales</span>
                </button>

                <button
                    type="button"
                    onClick={() => onSelectTab("citas")}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        activeTab === "citas"
                            ? "bg-primary text-white shadow-2xs"
                            : "bg-card hover:bg-surface-subtle text-foreground-soft border border-border"
                    }`}
                >
                    <CalendarCheck className="w-4 h-4" />
                    <span>Citas & Seguridad</span>
                    {totalUserAppointments > 0 && (
                        <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                activeTab === "citas" ? "bg-white/20 text-white" : "bg-accent text-accent-foreground"
                            }`}
                        >
                            {totalUserAppointments}
                        </span>
                    )}
                </button>
            </div>
        </div>
    );
}
