"use client";

import React, { useState } from "react";
import {
    ArrowLeft,
    IdCard,
    BookOpen,
    Layers,
    Info,
    Plus,
    Trash2,
    Save,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomSelect, CustomSelectOption } from "@/components/ui/custom-select";

const SEXO_OPTIONS: CustomSelectOption[] = [
    { value: "", label: "Sin definir" },
    { value: "H", label: "Hombre (H)" },
    { value: "M", label: "Mujer (M)" },
];

const ESTADO_EXPEDIENTE_OPTIONS: CustomSelectOption[] = [
    { value: "EN_ESTUDIOS", label: "En Estudios" },
    { value: "GRADUADO", label: "Graduado" },
    { value: "EN_DEVENGAMIENTO", label: "En Devengamiento" },
    { value: "DEVENGADO", label: "Devengado" },
    { value: "EN_COBRO", label: "En Cobro" },
    { value: "DESTITUIDO", label: "Destituido" },
    { value: "RENUNCIA", label: "Renuncia" },
    { value: "SUSPENDIDO", label: "Suspendido" },
];

const FINANCIAMIENTO_OPTIONS: CustomSelectOption[] = [
    { value: "Beca", label: "Beca UCE / Institucional" },
    { value: "Recursos Propios", label: "Recursos Propios" },
    { value: "Crédito Educativo", label: "Crédito Educativo" },
    { value: "Convenio Bilateral", label: "Convenio Bilateral" },
    { value: "Mixto", label: "Financiamiento Mixto" },
];

const TIPO_ADENDA_OPTIONS: CustomSelectOption[] = [
    { value: "Ampliación", label: "Ampliación" },
    { value: "Suspensión", label: "Suspensión" },
    { value: "Culminación", label: "Culminación" },
    { value: "Modificación", label: "Modificación" },
];

const ESTADO_DEVENGAMIENTO_OPTIONS: CustomSelectOption[] = [
    { value: "PENDIENTE", label: "Pendiente" },
    { value: "EN_CURSO", label: "En Curso" },
    { value: "FINALIZADO", label: "Finalizado / Devengado" },
    { value: "INCUMPLIDO", label: "Incumplido" },
];

export interface UserDetailEditViewProps {
    fullName: string;
    isDoctorando: boolean;
    editForm: any;
    setEditForm: React.Dispatch<React.SetStateAction<any>>;
    saving: boolean;
    handleSaveEdit: (e?: React.FormEvent) => Promise<void>;
    cancelEditing: () => void;
    handleAddObservacion: () => void;
    handleRemoveObservacion: (index: number) => void;
    handleUpdateObservacionItem: (index: number, newText: string) => void;
    handleAddAdenda: () => void;
    handleRemoveAdenda: (index: number) => void;
    handleUpdateAdendaItem: (index: number, field: string, value: any) => void;
}

type EditTabId = "identidad" | "expediente" | "adendas";

const INPUT_CLASS =
    "w-full h-9 px-3 bg-card border border-border rounded-xl text-xs sm:text-sm text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary transition-colors";

export function UserDetailEditView({
    fullName,
    isDoctorando,
    editForm,
    setEditForm,
    saving,
    handleSaveEdit,
    cancelEditing,
    handleAddObservacion,
    handleRemoveObservacion,
    handleUpdateObservacionItem,
    handleAddAdenda,
    handleRemoveAdenda,
    handleUpdateAdendaItem,
}: UserDetailEditViewProps) {
    const [activeTab, setActiveTab] = useState<EditTabId>("identidad");

    const tabs: { id: EditTabId; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
        { id: "identidad", label: "Identidad y Filiación", icon: IdCard },
        ...(isDoctorando
            ? [
                  {
                      id: "expediente" as const,
                      label: "Programa y Expediente",
                      icon: BookOpen,
                      badge: editForm.observacionesList?.length || undefined,
                  },
                  {
                      id: "adendas" as const,
                      label: "Adendas y Devengamiento",
                      icon: Layers,
                      badge: editForm.adendas?.length || undefined,
                  },
              ]
            : []),
    ];

    const mobileTabOptions: CustomSelectOption[] = tabs.map((tab, idx) => ({
        value: tab.id,
        label: `${idx + 1}. ${tab.label}`,
        count: tab.badge,
    }));

    return (
        <form onSubmit={handleSaveEdit} className="w-full space-y-4 animate-in fade-in duration-200">
            {/* Cabecera limpia sin tarjeta ni botones duplicados */}
            <header className="flex items-center gap-2.5 min-w-0 pt-1">
                <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground-muted hover:text-foreground transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Volver</span>
                </button>
                <span className="text-border-strong">/</span>
                <h1 className="text-base sm:text-lg font-bold text-foreground tracking-tight truncate">
                    Actualizar Información: {fullName}
                </h1>
            </header>

            {/* Contenedor único plano con pestañas */}
            <div className="w-full bg-card border border-border rounded-2xl">
                {/* Selector desplegable de sección en móvil/tablet */}
                {tabs.length > 1 && (
                    <div className="md:hidden border-b border-border bg-surface-subtle/40 rounded-t-2xl px-4 py-3 space-y-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                            Sección del Formulario
                        </span>
                        <CustomSelect
                            value={activeTab}
                            onChange={(val) => setActiveTab(val as EditTabId)}
                            options={mobileTabOptions}
                            placeholder="Seleccione sección..."
                            size="sm"
                            triggerClassName="h-9 bg-card"
                        />
                    </div>
                )}

                {/* Barra superior de pestañas en escritorio */}
                <div className="hidden md:flex border-b border-border bg-surface-subtle/40 rounded-t-2xl px-4 items-center justify-between gap-3">
                    <nav className="flex items-center gap-1" role="tablist" aria-label="Secciones de edición">
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`relative px-3.5 py-3 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                                        isActive
                                            ? "text-primary"
                                            : "text-foreground-muted hover:text-foreground"
                                    }`}
                                >
                                    <Icon className="w-3.5 h-3.5 shrink-0" />
                                    <span>{tab.label}</span>
                                    {tab.badge !== undefined && tab.badge > 0 && (
                                        <span
                                            className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                                                isActive
                                                    ? "bg-primary/10 text-primary"
                                                    : "bg-surface-hover text-muted-foreground"
                                            }`}
                                        >
                                            {tab.badge}
                                        </span>
                                    )}
                                    {isActive && (
                                        <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" />
                                    )}
                                </button>
                            );
                        })}
                    </nav>

                    <span
                        className="hidden xl:inline-flex items-center gap-1.5 text-[11px] text-muted-foreground shrink-0"
                        title="No es obligatorio llenar todos los campos. Nombre y correo se sincronizan automáticamente si el estudiante tiene cuenta activa."
                    >
                        <Info className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>Actualización parcial autorizada</span>
                    </span>
                </div>

                {/* PESTAÑA 1: Identidad y Filiación */}
                {activeTab === "identidad" && (
                    <div className="divide-y divide-border">
                        {/* 1. Datos Demográficos y de Identidad */}
                        <section className="p-5 space-y-3.5">
                            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Datos Demográficos y de Identidad
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Cédula de Identidad
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.cedula}
                                        onChange={(e) => setEditForm({ ...editForm, cedula: e.target.value })}
                                        placeholder="(Sin cédula registrada)"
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
                                        value={editForm.nombres}
                                        onChange={(e) => setEditForm({ ...editForm, nombres: e.target.value })}
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Apellidos
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.apellidos}
                                        onChange={(e) => setEditForm({ ...editForm, apellidos: e.target.value })}
                                        placeholder="(Sin registrar)"
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Correo Institucional (@uce.edu.ec)
                                    </label>
                                    <input
                                        type="email"
                                        value={editForm.correoInstitucional}
                                        onChange={(e) => setEditForm({ ...editForm, correoInstitucional: e.target.value })}
                                        placeholder="usuario@uce.edu.ec"
                                        className={`${INPUT_CLASS} font-mono`}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Teléfono de Contacto
                                    </label>
                                    <input
                                        type="tel"
                                        value={editForm.telefono}
                                        onChange={(e) => setEditForm({ ...editForm, telefono: e.target.value })}
                                        placeholder="(Sin teléfono registrado)"
                                        className={`${INPUT_CLASS} font-mono`}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2.5">
                                    <div className="space-y-1">
                                        <label className="text-xs font-medium text-foreground-soft block">
                                            Sexo
                                        </label>
                                        <CustomSelect
                                            value={editForm.sexo || ""}
                                            onChange={(val) => setEditForm({ ...editForm, sexo: val })}
                                            options={SEXO_OPTIONS}
                                            placeholder="Sin definir"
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
                                            value={editForm.fechaNacimiento}
                                            onChange={(e) => setEditForm({ ...editForm, fechaNacimiento: e.target.value })}
                                            className={INPUT_CLASS}
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* 2. Filiación Académica y Archivo UGD */}
                        {isDoctorando && (
                            <section className="p-5 space-y-3.5">
                                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    Filiación Académica y Archivo UGD
                                </h2>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                    <div className="space-y-1">
                                        <label className="text-xs font-medium text-foreground-soft block">
                                            Facultad UCE
                                        </label>
                                        <input
                                            type="text"
                                            value={editForm.facultad}
                                            onChange={(e) => setEditForm({ ...editForm, facultad: e.target.value })}
                                            placeholder="Ej: Jurisprudencia, Ciencias Políticas y Sociales"
                                            className={INPUT_CLASS}
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-medium text-foreground-soft block">
                                            Carrera / Departamento
                                        </label>
                                        <input
                                            type="text"
                                            value={editForm.carrera}
                                            onChange={(e) => setEditForm({ ...editForm, carrera: e.target.value })}
                                            placeholder="Ej: Derecho"
                                            className={INPUT_CLASS}
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="space-y-1">
                                            <label className="text-xs font-medium text-foreground-soft block">
                                                Carpeta UGD
                                            </label>
                                            <input
                                                type="text"
                                                value={editForm.carpeta}
                                                onChange={(e) => setEditForm({ ...editForm, carpeta: e.target.value })}
                                                placeholder="Ej: 14.1"
                                                className={INPUT_CLASS}
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs font-medium text-foreground-soft block">
                                                N° Nómina
                                            </label>
                                            <input
                                                type="number"
                                                value={editForm.numeroOrden}
                                                onChange={(e) => setEditForm({ ...editForm, numeroOrden: e.target.value })}
                                                placeholder="Ej: 9002"
                                                className={`${INPUT_CLASS} font-mono`}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                                        <label className="text-xs font-medium text-foreground-soft block">
                                            Título de Tercer Nivel
                                        </label>
                                        <input
                                            type="text"
                                            value={editForm.tituloTercerNivel}
                                            onChange={(e) => setEditForm({ ...editForm, tituloTercerNivel: e.target.value })}
                                            placeholder="Ej: Ingeniero en Sistemas..."
                                            className={INPUT_CLASS}
                                        />
                                    </div>

                                    <div className="space-y-1 sm:col-span-2">
                                        <label className="text-xs font-medium text-foreground-soft block">
                                            Título de Cuarto Nivel (Maestría)
                                        </label>
                                        <input
                                            type="text"
                                            value={editForm.tituloCuartoNivel}
                                            onChange={(e) => setEditForm({ ...editForm, tituloCuartoNivel: e.target.value })}
                                            placeholder="Ej: Magíster en Ciberseguridad"
                                            className={INPUT_CLASS}
                                        />
                                    </div>
                                </div>
                            </section>
                        )}
                    </div>
                )}

                {/* PESTAÑA 2: Programa y Expediente */}
                {activeTab === "expediente" && isDoctorando && (
                    <div className="divide-y divide-border">
                        {/* 3. Programa Doctoral, Destino y Convenio */}
                        <section className="p-5 space-y-3.5">
                            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Programa Doctoral, Destino y Convenio
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                <div className="space-y-1 sm:col-span-2">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Programa Doctoral Oficial
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.programaDoctoral}
                                        onChange={(e) => setEditForm({ ...editForm, programaDoctoral: e.target.value })}
                                        placeholder="Ej: Doctorado en Informática y Ciencias de la Computación"
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Título Académico a Obtener
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.tituloAObtener}
                                        onChange={(e) => setEditForm({ ...editForm, tituloAObtener: e.target.value })}
                                        placeholder="Ej: Doctor en Informática"
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Institución de Destino (Universidad)
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.institucionDestino}
                                        onChange={(e) => setEditForm({ ...editForm, institucionDestino: e.target.value })}
                                        placeholder="Ej: Universidad de Salamanca"
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        País de Destino
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.paisDestino}
                                        onChange={(e) => setEditForm({ ...editForm, paisDestino: e.target.value })}
                                        placeholder="Ej: España"
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Convenio Marco / Interinstitucional
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.convenio}
                                        onChange={(e) => setEditForm({ ...editForm, convenio: e.target.value })}
                                        placeholder="Ej: Convenio Específico de Colaboración..."
                                        className={INPUT_CLASS}
                                    />
                                </div>
                            </div>
                        </section>

                        {/* 4. Expediente Doctoral y Financiamiento */}
                        <section className="p-5 space-y-3.5">
                            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Expediente Doctoral, Contrato y Financiamiento
                            </h2>

                            <div className="space-y-1">
                                <label className="text-xs font-medium text-foreground-soft block">
                                    Tema de Tesis / Proyecto de Investigación
                                </label>
                                <textarea
                                    rows={2}
                                    value={editForm.tituloInvestigacion}
                                    onChange={(e) => setEditForm({ ...editForm, tituloInvestigacion: e.target.value })}
                                    placeholder="Ingrese o actualice el tema oficial de investigación doctoral..."
                                    className="w-full px-3 py-2 bg-card border border-border rounded-xl text-xs sm:text-sm text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary leading-relaxed"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                                <div className="space-y-1 lg:col-span-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Estado del Expediente
                                    </label>
                                    <CustomSelect
                                        value={editForm.estadoExpediente || "EN_ESTUDIOS"}
                                        onChange={(val) => setEditForm({ ...editForm, estadoExpediente: val })}
                                        options={ESTADO_EXPEDIENTE_OPTIONS}
                                        placeholder="Seleccione estado..."
                                        size="sm"
                                        triggerClassName="h-9"
                                    />
                                </div>

                                <div className="space-y-1 lg:col-span-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Financiamiento
                                    </label>
                                    <CustomSelect
                                        value={editForm.tipoFinanciamiento || "Beca"}
                                        onChange={(val) => setEditForm({ ...editForm, tipoFinanciamiento: val })}
                                        options={FINANCIAMIENTO_OPTIONS}
                                        placeholder="Seleccione financiamiento..."
                                        size="sm"
                                        triggerClassName="h-9"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Inicio Contrato
                                    </label>
                                    <input
                                        type="date"
                                        value={editForm.contratoInicio}
                                        onChange={(e) => setEditForm({ ...editForm, contratoInicio: e.target.value })}
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Fin Contrato
                                    </label>
                                    <input
                                        type="date"
                                        value={editForm.contratoFin}
                                        onChange={(e) => setEditForm({ ...editForm, contratoFin: e.target.value })}
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Duración (Meses)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.5"
                                        value={editForm.contratoMeses}
                                        onChange={(e) => setEditForm({ ...editForm, contratoMeses: e.target.value })}
                                        placeholder="Ej: 48"
                                        className={`${INPUT_CLASS} font-mono`}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Oficio Registro Proyecto
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.oficioRegistroProyecto}
                                        onChange={(e) => setEditForm({ ...editForm, oficioRegistroProyecto: e.target.value })}
                                        placeholder="Ej: UCE-UGD-2024-0341-O"
                                        className={`${INPUT_CLASS} font-mono`}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Fecha Oficio Registro
                                    </label>
                                    <input
                                        type="date"
                                        value={editForm.fechaOficioRegistro}
                                        onChange={(e) => setEditForm({ ...editForm, fechaOficioRegistro: e.target.value })}
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <label
                                    htmlFor="tieneApoyoProyecto"
                                    className="flex items-center gap-2.5 h-9 px-3 bg-surface-subtle/60 border border-border rounded-xl cursor-pointer select-none"
                                >
                                    <input
                                        type="checkbox"
                                        id="tieneApoyoProyecto"
                                        checked={editForm.tieneApoyoProyecto}
                                        onChange={(e) => setEditForm({ ...editForm, tieneApoyoProyecto: e.target.checked })}
                                        className="w-3.5 h-3.5 rounded text-primary focus:ring-primary cursor-pointer"
                                    />
                                    <span className="text-xs font-medium text-foreground truncate">
                                        Apoyo económico al proyecto
                                    </span>
                                </label>

                                <label
                                    htmlFor="tieneAlertaLegal"
                                    className="flex items-center gap-2.5 h-9 px-3 bg-destructive-bg/35 border border-destructive-border/60 rounded-xl cursor-pointer select-none"
                                >
                                    <input
                                        type="checkbox"
                                        id="tieneAlertaLegal"
                                        checked={editForm.tieneAlertaLegal}
                                        onChange={(e) => setEditForm({ ...editForm, tieneAlertaLegal: e.target.checked })}
                                        className="w-3.5 h-3.5 rounded text-destructive focus:ring-destructive cursor-pointer"
                                    />
                                    <span className="text-xs font-medium text-destructive truncate">
                                        Alerta legal / sancionatorio
                                    </span>
                                </label>
                            </div>
                        </section>

                        {/* Observaciones Oficiales integradas con divisores suaves */}
                        <section className="p-5 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    Observaciones Oficiales del Expediente
                                </h2>
                                <span className="text-[11px] font-mono text-muted-subtle">
                                    {editForm.observacionesList.length} registradas
                                </span>
                            </div>

                            {editForm.observacionesList.length > 0 && (
                                <div className="divide-y divide-border-subtle border border-border rounded-xl overflow-hidden">
                                    {editForm.observacionesList.map((obsText: string, idx: number) => (
                                        <div key={idx} className="flex items-start gap-2.5 px-3 py-2.5 bg-card">
                                            <span className="text-[10px] font-mono font-bold text-muted-foreground bg-surface-subtle px-1.5 py-0.5 rounded shrink-0 mt-1">
                                                #{idx + 1}
                                            </span>
                                            <textarea
                                                rows={2}
                                                value={obsText}
                                                onChange={(e) => handleUpdateObservacionItem(idx, e.target.value)}
                                                className="flex-1 bg-transparent border border-transparent focus:border-border rounded-lg px-2 py-1 text-xs text-foreground focus:outline-none leading-relaxed"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveObservacion(idx)}
                                                title="Eliminar observación"
                                                className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive-bg transition-colors shrink-0 cursor-pointer"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5 pt-1">
                                <div className="flex-1">
                                    <textarea
                                        rows={2}
                                        value={editForm.nuevaObservacion}
                                        onChange={(e) => setEditForm({ ...editForm, nuevaObservacion: e.target.value })}
                                        placeholder="Escribir nueva observación, resolución o nota oficial..."
                                        className="w-full px-3 py-2 bg-surface-subtle/50 focus:bg-card border border-border rounded-xl text-xs text-foreground placeholder:text-muted-subtle focus:outline-none focus:border-primary leading-relaxed"
                                    />
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleAddObservacion}
                                    disabled={!editForm.nuevaObservacion.trim()}
                                    className="rounded-xl border-border bg-card hover:bg-accent text-xs font-semibold gap-1.5 h-9 px-3.5 cursor-pointer shrink-0"
                                >
                                    <Plus className="w-3.5 h-3.5 text-primary" />
                                    <span>Incorporar</span>
                                </Button>
                            </div>
                        </section>
                    </div>
                )}

                {/* PESTAÑA 3: Adendas y Devengamiento */}
                {activeTab === "adendas" && isDoctorando && (
                    <div className="divide-y divide-border">
                        {/* 5. Adendas y Prórrogas de Contrato */}
                        <section className="p-5 space-y-3.5">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    Adendas y Prórrogas de Contrato
                                </h2>
                                <span className="text-[11px] font-mono text-muted-subtle">
                                    {editForm.adendas.length} adenda(s)
                                </span>
                            </div>

                            {editForm.adendas.length > 0 ? (
                                <div className="divide-y divide-border-subtle border border-border rounded-xl">
                                    {editForm.adendas.map((ad: any, idx: number) => (
                                        <div
                                            key={ad.id || idx}
                                            className="p-3 bg-card first:rounded-t-xl last:rounded-b-xl grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                                        >
                                            <div className="sm:col-span-2 flex items-center justify-between sm:justify-start gap-2">
                                                <span className="text-[11px] font-mono font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-md">
                                                    Adenda #{ad.numeroAdenda}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveAdenda(idx)}
                                                    title="Eliminar esta adenda"
                                                    className="sm:hidden p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive-bg transition-colors cursor-pointer"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>

                                            <div className="sm:col-span-3">
                                                <CustomSelect
                                                    value={ad.tipoModificacion || "Ampliación"}
                                                    onChange={(val) => handleUpdateAdendaItem(idx, "tipoModificacion", val)}
                                                    options={TIPO_ADENDA_OPTIONS}
                                                    placeholder="Tipo..."
                                                    size="sm"
                                                    triggerClassName="h-9"
                                                />
                                            </div>

                                            <div className="sm:col-span-2">
                                                <input
                                                    type="number"
                                                    step="0.5"
                                                    value={ad.meses}
                                                    onChange={(e) => handleUpdateAdendaItem(idx, "meses", e.target.value)}
                                                    placeholder="Meses"
                                                    aria-label="Duración en meses"
                                                    className={`${INPUT_CLASS} font-mono`}
                                                />
                                            </div>

                                            <div className="sm:col-span-2">
                                                <input
                                                    type="date"
                                                    value={ad.fechaInicio}
                                                    onChange={(e) => handleUpdateAdendaItem(idx, "fechaInicio", e.target.value)}
                                                    aria-label="Fecha inicio adenda"
                                                    className={INPUT_CLASS}
                                                />
                                            </div>

                                            <div className="sm:col-span-2">
                                                <input
                                                    type="date"
                                                    value={ad.fechaFin}
                                                    onChange={(e) => handleUpdateAdendaItem(idx, "fechaFin", e.target.value)}
                                                    aria-label="Fecha fin adenda"
                                                    className={INPUT_CLASS}
                                                />
                                            </div>

                                            <div className="hidden sm:flex sm:col-span-1 justify-end">
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveAdenda(idx)}
                                                    title="Eliminar esta adenda"
                                                    className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive-bg transition-colors cursor-pointer"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-muted-subtle italic py-2">
                                    Sin adendas previas registradas en este expediente.
                                </p>
                            )}

                            {/* Fila compacta para añadir nueva adenda */}
                            <div className="p-3 rounded-xl bg-surface-subtle/50 border border-dashed border-border-strong grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                                <div className="sm:col-span-3 space-y-1">
                                    <label className="text-[11px] font-medium text-muted-foreground block">
                                        Nueva Adenda #{editForm.adendas.length + 1} · Tipo
                                    </label>
                                    <CustomSelect
                                        value={editForm.nuevaAdenda.tipoModificacion || "Ampliación"}
                                        onChange={(val) =>
                                            setEditForm({
                                                ...editForm,
                                                nuevaAdenda: { ...editForm.nuevaAdenda, tipoModificacion: val },
                                            })
                                        }
                                        options={TIPO_ADENDA_OPTIONS}
                                        placeholder="Tipo..."
                                        size="sm"
                                        triggerClassName="h-9"
                                    />
                                </div>

                                <div className="sm:col-span-2 space-y-1">
                                    <label className="text-[11px] font-medium text-muted-foreground block">
                                        Meses
                                    </label>
                                    <input
                                        type="number"
                                        step="0.5"
                                        value={editForm.nuevaAdenda.meses}
                                        onChange={(e) =>
                                            setEditForm({
                                                ...editForm,
                                                nuevaAdenda: { ...editForm.nuevaAdenda, meses: e.target.value },
                                            })
                                        }
                                        placeholder="Ej: 12"
                                        className={`${INPUT_CLASS} font-mono`}
                                    />
                                </div>

                                <div className="sm:col-span-2 space-y-1">
                                    <label className="text-[11px] font-medium text-muted-foreground block">
                                        Inicio
                                    </label>
                                    <input
                                        type="date"
                                        value={editForm.nuevaAdenda.fechaInicio}
                                        onChange={(e) =>
                                            setEditForm({
                                                ...editForm,
                                                nuevaAdenda: { ...editForm.nuevaAdenda, fechaInicio: e.target.value },
                                            })
                                        }
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="sm:col-span-2 space-y-1">
                                    <label className="text-[11px] font-medium text-muted-foreground block">
                                        Fin
                                    </label>
                                    <input
                                        type="date"
                                        value={editForm.nuevaAdenda.fechaFin}
                                        onChange={(e) =>
                                            setEditForm({
                                                ...editForm,
                                                nuevaAdenda: { ...editForm.nuevaAdenda, fechaFin: e.target.value },
                                            })
                                        }
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="sm:col-span-3">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleAddAdenda}
                                        className="w-full rounded-xl border-border bg-card hover:bg-accent text-xs font-semibold gap-1.5 h-9 cursor-pointer"
                                    >
                                        <Plus className="w-3.5 h-3.5 text-primary" />
                                        <span>Agregar Adenda</span>
                                    </Button>
                                </div>
                            </div>
                        </section>

                        {/* 6. Compromiso de Devengamiento Institucional */}
                        <section className="p-5 space-y-3.5">
                            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Compromiso de Devengamiento Institucional
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Registro SENESCYT
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.registroSenescyt}
                                        onChange={(e) => setEditForm({ ...editForm, registroSenescyt: e.target.value })}
                                        placeholder="Ej: 7241180985"
                                        className={`${INPUT_CLASS} font-mono`}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Estado del Devengamiento
                                    </label>
                                    <CustomSelect
                                        value={editForm.devengamientoEstado || "PENDIENTE"}
                                        onChange={(val) => setEditForm({ ...editForm, devengamientoEstado: val })}
                                        options={ESTADO_DEVENGAMIENTO_OPTIONS}
                                        placeholder="Seleccione estado..."
                                        size="sm"
                                        triggerClassName="h-9"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Tiempo a Devengar
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.tiempoTexto}
                                        onChange={(e) => setEditForm({ ...editForm, tiempoTexto: e.target.value })}
                                        placeholder="Ej: 8 años y 10 meses"
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Inicio de Devengamiento
                                    </label>
                                    <input
                                        type="date"
                                        value={editForm.devengamientoFechaInicio}
                                        onChange={(e) => setEditForm({ ...editForm, devengamientoFechaInicio: e.target.value })}
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Fin Estimado
                                    </label>
                                    <input
                                        type="date"
                                        value={editForm.devengamientoFechaFinEstimada}
                                        onChange={(e) => setEditForm({ ...editForm, devengamientoFechaFinEstimada: e.target.value })}
                                        className={INPUT_CLASS}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Oficio de Notificación
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.oficioNotificacion}
                                        onChange={(e) => setEditForm({ ...editForm, oficioNotificacion: e.target.value })}
                                        placeholder="Ej: UCE-UGD-2026-0394-O"
                                        className={`${INPUT_CLASS} font-mono`}
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Oficio Acta de Terminación
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.oficioActaTerminacion}
                                        onChange={(e) => setEditForm({ ...editForm, oficioActaTerminacion: e.target.value })}
                                        placeholder="Ej: ACTA-TERM-2026-01"
                                        className={`${INPUT_CLASS} font-mono`}
                                    />
                                </div>

                                <div className="space-y-1 sm:col-span-2 lg:col-span-2">
                                    <label className="text-xs font-medium text-foreground-soft block">
                                        Oficio Cierre Proyecto
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.oficioCierreProyecto}
                                        onChange={(e) => setEditForm({ ...editForm, oficioCierreProyecto: e.target.value })}
                                        placeholder="Ej: CIERRE-PROY-009"
                                        className={`${INPUT_CLASS} font-mono`}
                                    />
                                </div>
                            </div>
                        </section>
                    </div>
                )}

                {/* Única barra de acciones fija abajo */}
                <footer className="sticky bottom-0 z-20 bg-card/95 backdrop-blur rounded-b-2xl px-5 py-3.5 border-t border-border flex items-center justify-between gap-3">
                    <p className="hidden sm:block text-[11px] text-muted-foreground truncate">
                        Actualización parcial autorizada · Nombre y correo se sincronizan automáticamente si tiene cuenta activa.
                    </p>
                    <div className="flex items-center justify-end gap-2 w-full sm:w-auto shrink-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={cancelEditing}
                            disabled={saving}
                            className="flex-1 sm:flex-initial rounded-xl border-border bg-card hover:bg-surface-hover text-xs font-medium h-9 px-4 cursor-pointer"
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            disabled={saving}
                            className="flex-1 sm:flex-initial bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold h-9 px-4 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Guardando...</span>
                                </>
                            ) : (
                                <>
                                    <Save className="w-3.5 h-3.5" />
                                    <span>Guardar Cambios</span>
                                </>
                            )}
                        </Button>
                    </div>
                </footer>
            </div>
        </form>
    );
}
