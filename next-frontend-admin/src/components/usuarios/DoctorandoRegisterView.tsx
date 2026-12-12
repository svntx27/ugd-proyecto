"use client";

import React from "react";
import {
    ArrowLeft,
    Check,
    Loader2,
    Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomSelect, CustomSelectOption } from "@/components/ui/custom-select";
import { NewDoctorandoPayload } from "@/services/user.service";

const SEXO_OPTIONS: CustomSelectOption[] = [
    { value: "", label: "Sin definir" },
    { value: "H", label: "Hombre (H)" },
    { value: "M", label: "Mujer (M)" },
];

export interface DoctorandoRegisterViewProps {
    form: NewDoctorandoPayload;
    onChange: (form: NewDoctorandoPayload) => void;
    onSubmit: (e: React.FormEvent) => void;
    onCancel: () => void;
    isSubmitting: boolean;
}

const INPUT_CLASS =
    "w-full h-9 px-3 bg-card border border-border rounded-xl text-xs sm:text-sm text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary transition-colors";

export function DoctorandoRegisterView({
    form,
    onChange,
    onSubmit,
    onCancel,
    isSubmitting,
}: DoctorandoRegisterViewProps) {
    return (
        <form onSubmit={onSubmit} className="w-full space-y-4 animate-in fade-in duration-200">
            {/* Cabecera limpia sin tarjeta ni botones duplicados */}
            <header className="flex items-center gap-2.5 min-w-0 pt-1">
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground-muted hover:text-foreground transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Volver al Directorio</span>
                </button>
                <span className="text-border-strong">/</span>
                <h1 className="text-base sm:text-lg font-bold text-foreground tracking-tight truncate">
                    Registrar Nuevo Estudiante Doctorando
                </h1>
            </header>

            {/* Contenedor único plano con divisiones finas */}
            <div className="w-full bg-card border border-border rounded-2xl divide-y divide-border">
                {/* Franja sutil de Flujo de Pre-registro */}
                <div className="bg-muted/30 rounded-t-2xl px-5 py-3 flex items-start sm:items-center gap-2.5 text-xs text-foreground-muted">
                    <Info className="w-4 h-4 text-primary shrink-0 mt-0.5 sm:mt-0" />
                    <p className="leading-relaxed">
                        <strong className="text-foreground">Flujo de Pre-registro:</strong> El estudiante se registrará en estado{" "}
                        <strong className="text-foreground">Pre-registrado</strong> y definirá su contraseña de forma autónoma en el portal de usuarios con su cédula y correo{" "}
                        <span className="font-mono text-primary">@uce.edu.ec</span>.
                    </p>
                </div>

                {/* 1. Datos Demográficos y de Identidad */}
                <section className="p-5 space-y-3.5">
                    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Datos Demográficos y de Identidad
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Cédula o Documento de Identidad <span className="text-destructive">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="Ej: 1712345678"
                                maxLength={15}
                                value={form.cedula}
                                onChange={(e) => onChange({ ...form, cedula: e.target.value })}
                                className={`${INPUT_CLASS} font-mono`}
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Nombres <span className="text-destructive">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="Ej: Dennis Adrian"
                                value={form.nombres}
                                onChange={(e) => onChange({ ...form, nombres: e.target.value })}
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Apellidos <span className="text-destructive">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="Ej: Trujillo Vistin"
                                value={form.apellidos}
                                onChange={(e) => onChange({ ...form, apellidos: e.target.value })}
                                className={INPUT_CLASS}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-medium text-foreground-soft flex items-center justify-between">
                                <span>
                                    Correo Institucional <span className="text-destructive">*</span>
                                </span>
                                <span className="text-[10px] font-mono font-semibold text-primary">
                                    @uce.edu.ec
                                </span>
                            </label>
                            <input
                                type="email"
                                required
                                placeholder="usuario.doctorando@uce.edu.ec"
                                value={form.correoInstitucional}
                                onChange={(e) => onChange({ ...form, correoInstitucional: e.target.value })}
                                className={`${INPUT_CLASS} font-mono`}
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Teléfono (Opcional)
                            </label>
                            <input
                                type="tel"
                                placeholder="Ej: 0991234567"
                                value={form.telefono || ""}
                                onChange={(e) => onChange({ ...form, telefono: e.target.value })}
                                className={`${INPUT_CLASS} font-mono`}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-foreground-soft block">
                                    Sexo
                                </label>
                                <CustomSelect
                                    value={form.sexo || ""}
                                    onChange={(val) => onChange({ ...form, sexo: val })}
                                    options={SEXO_OPTIONS}
                                    placeholder="Sexo..."
                                    size="sm"
                                    triggerClassName="h-9"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-foreground-soft block">
                                    Nacimiento
                                </label>
                                <input
                                    type="date"
                                    value={form.fechaNacimiento || ""}
                                    onChange={(e) => onChange({ ...form, fechaNacimiento: e.target.value })}
                                    className={INPUT_CLASS}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* 2. Filiación Académica y Archivo UGD (Opcional) */}
                <section className="p-5 space-y-3.5">
                    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Filiación Académica y Archivo UGD (Opcional)
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Título de Tercer Nivel
                            </label>
                            <input
                                type="text"
                                placeholder="Ej: Ingeniero en Sistemas"
                                value={form.tituloTercerNivel || ""}
                                onChange={(e) => onChange({ ...form, tituloTercerNivel: e.target.value })}
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Título de Cuarto Nivel
                            </label>
                            <input
                                type="text"
                                placeholder="Ej: Magíster en Ciberseguridad"
                                value={form.tituloCuartoNivel || ""}
                                onChange={(e) => onChange({ ...form, tituloCuartoNivel: e.target.value })}
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                Carpeta Física en Archivo UGD
                            </label>
                            <input
                                type="text"
                                placeholder="Ej: TEST-02"
                                value={form.carpeta || ""}
                                onChange={(e) => onChange({ ...form, carpeta: e.target.value })}
                                className={INPUT_CLASS}
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-foreground-soft block">
                                N° Orden / Nómina
                            </label>
                            <input
                                type="number"
                                placeholder="Ej: 9002"
                                value={form.numeroOrden !== null && form.numeroOrden !== undefined ? form.numeroOrden : ""}
                                onChange={(e) => onChange({ ...form, numeroOrden: e.target.value ? Number(e.target.value) : null })}
                                className={`${INPUT_CLASS} font-mono`}
                            />
                        </div>
                    </div>
                </section>

                {/* Única barra de acciones fija abajo */}
                <footer className="sticky bottom-0 z-20 bg-card/95 backdrop-blur rounded-b-2xl px-5 py-3.5 flex items-center justify-between gap-3">
                    <p className="hidden sm:block text-[11px] text-muted-foreground truncate">
                        Los campos marcados con <span className="text-destructive font-semibold">*</span> son obligatorios.
                    </p>
                    <div className="flex items-center justify-end gap-2 w-full sm:w-auto shrink-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCancel}
                            disabled={isSubmitting}
                            className="flex-1 sm:flex-initial rounded-xl border-border bg-card hover:bg-surface-hover text-xs font-medium h-9 px-4 cursor-pointer"
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1 sm:flex-initial bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold h-9 px-4 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Registrando...</span>
                                </>
                            ) : (
                                <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Guardar Pre-registro</span>
                                </>
                            )}
                        </Button>
                    </div>
                </footer>
            </div>
        </form>
    );
}
