"use client";

import React from "react";
import {
    Eye,
    EyeOff,
    AlertTriangle,
    ArrowLeft,
    Check,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Representative } from "@/services/appointment.service";
import { getRoleMeta } from "@/lib/role-badge.helper";

export interface AdminRoleOption {
    code: string;
    label: string;
    description: string;
    badgeClass: string;
}

export interface RepresentanteFormViewProps {
    isEdit: boolean;
    selectedRep: Representative | null;
    nombre: string;
    onNombreChange: (val: string) => void;
    email: string;
    onEmailChange: (val: string) => void;
    password: string;
    onPasswordChange: (val: string) => void;
    confirmPassword: string;
    onConfirmPasswordChange: (val: string) => void;
    showPassword: boolean;
    onToggleShowPassword: () => void;
    roleCode: string;
    onRoleCodeChange: (val: string) => void;
    title: string;
    onTitleChange: (val: string) => void;
    ubicacion: string;
    onUbicacionChange: (val: string) => void;
    estado: "activo" | "pausado";
    onEstadoChange: (val: "activo" | "pausado") => void;
    userIsActive: boolean;
    onUserIsActiveChange: (val: boolean) => void;
    submitting: boolean;
    onBack: () => void;
    onSubmit: () => Promise<void> | void;
    suggestedRoles: string[];
    adminRoles: AdminRoleOption[];
}

export function RepresentanteFormView({
    isEdit,
    selectedRep,
    nombre,
    onNombreChange,
    email,
    onEmailChange,
    password,
    onPasswordChange,
    confirmPassword,
    onConfirmPasswordChange,
    showPassword,
    onToggleShowPassword,
    roleCode,
    onRoleCodeChange,
    title,
    onTitleChange,
    ubicacion,
    onUbicacionChange,
    estado,
    onEstadoChange,
    userIsActive,
    onUserIsActiveChange,
    submitting,
    onBack,
    onSubmit,
    suggestedRoles,
    adminRoles,
}: RepresentanteFormViewProps) {
    const isAvailable = estado === "activo";

    return (
        <div className="w-full pb-10 space-y-4 animate-in fade-in duration-200">
            {/* Cabecera mínima directamente sobre el fondo del dashboard */}
            <header className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2.5 min-w-0">
                    <button
                        type="button"
                        onClick={onBack}
                        disabled={submitting}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground-muted hover:text-foreground transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Volver</span>
                    </button>
                    <span className="text-border-strong">/</span>
                    <h1 className="text-base sm:text-lg font-bold text-foreground tracking-tight truncate">
                        {isEdit
                            ? `Editar Representante: ${selectedRep?.nombre || selectedRep?.name}`
                            : "Registrar Nuevo Representante UGD"}
                    </h1>
                    {isEdit && selectedRep && (
                        <span className="text-[10px] font-mono font-semibold text-muted-foreground bg-surface-subtle border border-border px-1.5 py-0.5 rounded-md shrink-0">
                            #{selectedRep.id}
                        </span>
                    )}
                </div>
            </header>

            {/* Contenedor único plano con divisiones finas */}
            <div className="bg-card border border-border rounded-2xl divide-y divide-border">
                {/* 1. Identidad y Sede */}
                <section className="p-5 space-y-3.5">
                    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Identidad y Sede
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Nombres y Apellidos <span className="text-destructive">*</span>
                            </label>
                            <Input
                                placeholder="Ej: Dr. Galo Javier González Hernández"
                                value={nombre}
                                onChange={(e) => onNombreChange(e.target.value)}
                                className="h-9 bg-card border-border focus:border-primary rounded-xl text-xs sm:text-sm"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Cargo Institucional
                            </label>
                            <Input
                                placeholder="Ej: Director UGD / Analista de Procesos"
                                value={title}
                                onChange={(e) => onTitleChange(e.target.value)}
                                className="h-9 bg-card border-border focus:border-primary rounded-xl text-xs sm:text-sm"
                            />
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                {suggestedRoles.map((role) => (
                                    <button
                                        key={role}
                                        type="button"
                                        onClick={() => onTitleChange(role)}
                                        className="text-[10px] px-2 py-0.5 rounded-md border border-border-subtle bg-surface-subtle/70 hover:bg-surface-hover text-muted-foreground hover:text-foreground font-medium transition-colors cursor-pointer"
                                    >
                                        + {role}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Correo Institucional {!isEdit && <span className="text-destructive">*</span>}
                            </label>
                            <Input
                                type="email"
                                placeholder="ejemplo.funcionario@uce.edu.ec"
                                value={email}
                                onChange={(e) => onEmailChange(e.target.value)}
                                className="h-9 bg-card border-border focus:border-primary rounded-xl text-xs sm:text-sm"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Ventanilla / Sede de Atención
                            </label>
                            <Input
                                value={ubicacion}
                                onChange={(e) => onUbicacionChange(e.target.value)}
                                placeholder="Unidad de Gestión de Doctorados - Módulo 1"
                                className="h-9 bg-card border-border focus:border-primary rounded-xl text-xs sm:text-sm text-foreground"
                            />
                        </div>
                    </div>
                </section>

                {/* 2. Acceso y Seguridad */}
                <section className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Acceso y Seguridad
                        </h2>
                        {isEdit && (
                            <span className="text-[11px] text-muted-subtle">
                                Dejar en blanco para conservar la contraseña actual
                            </span>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                {isEdit ? "Nueva Contraseña" : "Contraseña Inicial"}{" "}
                                {!isEdit && <span className="text-destructive">*</span>}
                            </label>
                            <div className="relative">
                                <Input
                                    type={showPassword ? "text" : "password"}
                                    placeholder={isEdit ? "Opcional" : "Mínimo 6 caracteres"}
                                    value={password}
                                    onChange={(e) => onPasswordChange(e.target.value)}
                                    className="h-9 bg-card border-border focus:border-primary rounded-xl text-xs sm:text-sm pr-9"
                                />
                                <button
                                    type="button"
                                    onClick={onToggleShowPassword}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1 cursor-pointer"
                                    aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                                >
                                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Confirmar Contraseña {(!isEdit || password) && <span className="text-destructive">*</span>}
                            </label>
                            <Input
                                type={showPassword ? "text" : "password"}
                                placeholder="Repite la contraseña asignada"
                                value={confirmPassword}
                                onChange={(e) => onConfirmPasswordChange(e.target.value)}
                                disabled={isEdit && !password}
                                className={`h-9 bg-card border-border rounded-xl text-xs sm:text-sm ${
                                    confirmPassword && password !== confirmPassword
                                        ? "border-destructive focus:border-destructive"
                                        : "focus:border-primary"
                                }`}
                            />
                            {confirmPassword && password !== confirmPassword && (
                                <p className="text-[11px] text-destructive flex items-center gap-1 pt-0.5">
                                    <AlertTriangle className="w-3 h-3 shrink-0" />
                                    <span>Las contraseñas no coinciden.</span>
                                </p>
                            )}
                        </div>
                    </div>
                </section>

                {/* 3. Nivel de Acceso y Rol */}
                <section className="p-5 space-y-3">
                    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Nivel de Acceso y Rol
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        {adminRoles.map((role) => {
                            const isSelected = roleCode === role.code;
                            const roleMeta = getRoleMeta(role.code);

                            return (
                                <button
                                    key={role.code}
                                    type="button"
                                    title={role.description}
                                    onClick={() => {
                                        onRoleCodeChange(role.code);
                                        if (!title) onTitleChange(role.label);
                                    }}
                                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                                        isSelected
                                            ? `${roleMeta.bgClass} ${roleMeta.borderClass} ring-1 ring-inset ring-black/5`
                                            : "bg-card border-border hover:border-border-strong hover:bg-surface-subtle/50"
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-foreground truncate">
                                            {role.label}
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md border shrink-0 ${roleMeta.bgClass} ${roleMeta.borderClass} ${roleMeta.textClass}`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full ${roleMeta.dotClass}`} />
                                            {roleMeta.shortLabel}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground truncate">
                                        {role.description}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* 4. Estados (Switches compactos) */}
                <section className="p-5 space-y-3">
                    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Estados de Operación
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Toggle Estado de Cuenta */}
                        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-border bg-surface-subtle/35">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-foreground">
                                        Estado de Cuenta
                                    </span>
                                    <span
                                        className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                            userIsActive
                                                ? "bg-success-bg text-success"
                                                : "bg-destructive-bg text-destructive"
                                        }`}
                                    >
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full ${
                                                userIsActive ? "bg-success-dot" : "bg-destructive"
                                            }`}
                                        />
                                        {userIsActive ? "Habilitada" : "Bloqueada"}
                                    </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                    Acceso al panel administrativo
                                </p>
                            </div>

                            <button
                                type="button"
                                role="switch"
                                aria-checked={userIsActive}
                                aria-label="Alternar estado de cuenta"
                                onClick={() => onUserIsActiveChange(!userIsActive)}
                                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                    userIsActive ? "bg-success-dot" : "bg-border-strong"
                                }`}
                            >
                                <span
                                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                                        userIsActive ? "translate-x-4.5" : "translate-x-1"
                                    }`}
                                />
                            </button>
                        </div>

                        {/* Toggle Disponibilidad para Citas */}
                        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-border bg-surface-subtle/35">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-foreground">
                                        Disponibilidad para Citas
                                    </span>
                                    <span
                                        className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                            isAvailable
                                                ? "bg-success-bg text-success"
                                                : "bg-warning-bg text-warning"
                                        }`}
                                    >
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full ${
                                                isAvailable ? "bg-success-dot" : "bg-warning-dot"
                                            }`}
                                        />
                                        {isAvailable ? "Activa" : "Pausada"}
                                    </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                    Visible en el portal de estudiantes
                                </p>
                            </div>

                            <button
                                type="button"
                                role="switch"
                                aria-checked={isAvailable}
                                aria-label="Alternar disponibilidad para citas"
                                onClick={() => onEstadoChange(isAvailable ? "pausado" : "activo")}
                                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                    isAvailable ? "bg-success-dot" : "bg-warning-dot"
                                }`}
                            >
                                <span
                                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                                        isAvailable ? "translate-x-4.5" : "translate-x-1"
                                    }`}
                                />
                            </button>
                        </div>
                    </div>
                </section>

                {/* 5. Única barra de acciones fija abajo */}
                <footer className="sticky bottom-0 z-20 bg-card/95 backdrop-blur rounded-b-2xl px-5 py-3.5 flex items-center justify-between gap-3">
                    <p className="hidden sm:block text-[11px] text-muted-foreground truncate">
                        {isEdit
                            ? "Los cambios se aplicarán de inmediato."
                            : "Se creará el acceso al panel y el perfil de atención presencial."}
                    </p>
                    <div className="flex items-center justify-end gap-2 w-full sm:w-auto shrink-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onBack}
                            disabled={submitting}
                            className="flex-1 sm:flex-initial rounded-xl border-border bg-card hover:bg-surface-hover text-xs font-medium h-9 px-4 cursor-pointer"
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            onClick={onSubmit}
                            disabled={submitting}
                            className="flex-1 sm:flex-initial bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl text-xs h-9 px-4 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>{isEdit ? "Guardando..." : "Registrando..."}</span>
                                </>
                            ) : (
                                <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>
                                        {isEdit
                                            ? "Actualizar Representante"
                                            : "Registrar y Asignar Credenciales"}
                                    </span>
                                </>
                            )}
                        </Button>
                    </div>
                </footer>
            </div>
        </div>
    );
}
