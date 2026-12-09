"use client";

import React from "react";
import {
    Database,
    FileJson,
    FileCode2,
    TableProperties,
    FileText,
    FileSpreadsheet,
    FileType,
    ShieldCheck,
    Download,
    Lock,
    AlertTriangle,
    Loader2,
    CheckCircle2,
    ClipboardCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { SettingsField } from "./SettingsField";

export type SystemExportAction =
    | "backup_json"
    | "backup_sql"
    | "backup_schema"
    | "audit_pdf"
    | "audit_excel"
    | "audit_csv";

interface ActionMeta {
    title: string;
    buttonLabel: string;
    description: string;
    warning: string;
}

const ACTION_META: Record<SystemExportAction, ActionMeta> = {
    backup_json: {
        title: "Respaldo de Base de Datos (JSON)",
        buttonLabel: "Confirmar y Descargar JSON",
        description: "Confirma tu contraseña de desarrollador para descargar el volcado estructurado en JSON.",
        warning: "El archivo JSON contiene registros administrativos, citas y configuraciones del sistema UGD (sin hashes de contraseña).",
    },
    backup_sql: {
        title: "Respaldo Completo PostgreSQL (.sql)",
        buttonLabel: "Confirmar y Descargar SQL",
        description: "Confirma tu contraseña para generar el archivo SQL ejecutable con estructura DDL y datos completos.",
        warning: "Este archivo permite restaurar la base de datos completa. Guárdalo en un almacenamiento cifrado y de acceso restringido.",
    },
    backup_schema: {
        title: "Esquema de Tablas PostgreSQL (.sql)",
        buttonLabel: "Confirmar y Descargar Schema",
        description: "Confirma tu contraseña para exportar el DDL estructural (tablas, claves primarias, foráneas e índices).",
        warning: "El archivo contiene únicamente la definición estructural del esquema (sin datos de usuarios ni citas).",
    },
    audit_pdf: {
        title: "Informe de Auditoría del Sistema (PDF)",
        buttonLabel: "Confirmar y Generar PDF",
        description: "Confirma tu contraseña para emitir el documento técnico de auditoría del sistema en PDF.",
        warning: "El informe incluye inventario de tablas, matriz de roles/permisos, representantes y configuración vigente (sin contraseñas).",
    },
    audit_excel: {
        title: "Auditoría del Sistema (Excel .xlsx)",
        buttonLabel: "Confirmar y Generar Excel",
        description: "Confirma tu contraseña para exportar el libro Excel multi-hoja de auditoría del sistema.",
        warning: "El libro contiene hojas separadas de resumen, inventario de tablas, roles, representantes y configuración vigente (sin contraseñas).",
    },
    audit_csv: {
        title: "Auditoría del Sistema (CSV)",
        buttonLabel: "Confirmar y Generar CSV",
        description: "Confirma tu contraseña para exportar los registros de auditoría del sistema en formato CSV.",
        warning: "El archivo CSV en UTF-8 incluye metadatos, inventario de tablas, roles y parámetros vigentes del sistema (sin contraseñas).",
    },
};

export interface DatabaseBackupSectionProps {
    isDeveloper: boolean;
    onRequestExport: (action: SystemExportAction) => void;
    selectedAction: SystemExportAction | null;
    isOpen: boolean;
    onClose: () => void;
    adminPassword: string;
    onPasswordChange: (val: string) => void;
    includePasswordHashes: boolean;
    onIncludePasswordHashesChange: (val: boolean) => void;
    onSubmit: () => void;
    downloadingBackup: boolean;
}

export function DatabaseBackupSection({
    isDeveloper,
    onRequestExport,
    selectedAction,
    isOpen,
    onClose,
    adminPassword,
    onPasswordChange,
    includePasswordHashes,
    onIncludePasswordHashesChange,
    onSubmit,
    downloadingBackup,
}: DatabaseBackupSectionProps) {
    if (!isDeveloper) return null;

    const currentMeta = selectedAction ? ACTION_META[selectedAction] : ACTION_META.backup_json;

    return (
        <>
            <div className="space-y-8">
                {/* 1. Respaldos de Base de Datos */}
                <SettingsSectionCard
                    icon={Database}
                    title="Respaldo de Base de Datos"
                    description="Exportación completa o estructural de PostgreSQL Neon para recuperación ante desastres, migraciones y auditoría técnica."
                    badge={
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-light text-gold-text border border-gold-border">
                            Técnico
                        </span>
                    }
                >
                    <div className="space-y-6">
                        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-border-subtle">
                            <div className="space-y-1">
                                <dt className="text-[11px] font-medium text-muted-subtle uppercase tracking-wider">
                                    Motor DB
                                </dt>
                                <dd className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5">
                                    <Database className="w-3.5 h-3.5 text-primary shrink-0" />
                                    PostgreSQL Neon
                                </dd>
                            </div>

                            <div className="space-y-1">
                                <dt className="text-[11px] font-medium text-muted-subtle uppercase tracking-wider">
                                    Formatos Disponibles
                                </dt>
                                <dd className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5">
                                    <FileCode2 className="w-3.5 h-3.5 text-primary shrink-0" />
                                    SQL Completo, Schema y JSON
                                </dd>
                            </div>

                            <div className="space-y-1">
                                <dt className="text-[11px] font-medium text-muted-subtle uppercase tracking-wider">
                                    Seguridad
                                </dt>
                                <dd className="text-xs sm:text-sm font-semibold text-success flex items-center gap-1.5">
                                    <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" />
                                    Verificación con Contraseña
                                </dd>
                            </div>
                        </dl>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                            {/* SQL Completo */}
                            <div className="p-4 rounded-2xl bg-surface-subtle border border-border flex flex-col justify-between gap-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="p-2 rounded-xl bg-card border border-border text-primary">
                                            <FileCode2 className="w-4 h-4" />
                                        </span>
                                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                                            Restauración 1:1
                                        </span>
                                    </div>
                                    <h4 className="text-sm font-bold text-foreground pt-1">
                                        Respaldo SQL Completo
                                    </h4>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        DDL + sentencias <code className="font-mono text-[11px]">INSERT</code> en orden de claves foráneas y secuencias para restaurar toda la DB.
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    onClick={() => onRequestExport("backup_sql")}
                                    className="w-full text-xs"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    Descargar SQL (.sql)
                                </Button>
                            </div>

                            {/* Solo Schema SQL */}
                            <div className="p-4 rounded-2xl bg-surface-subtle border border-border flex flex-col justify-between gap-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="p-2 rounded-xl bg-card border border-border text-primary">
                                            <TableProperties className="w-4 h-4" />
                                        </span>
                                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-hover text-foreground-muted border border-border">
                                            Solo DDL
                                        </span>
                                    </div>
                                    <h4 className="text-sm font-bold text-foreground pt-1">
                                        Schema de Tablas SQL
                                    </h4>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        Estructura viva de tablas, tipos, llaves primarias, foráneas e índices extraídos de PostgreSQL (sin datos).
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => onRequestExport("backup_schema")}
                                    className="w-full text-xs border-border hover:bg-surface-hover"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    Descargar Schema (.sql)
                                </Button>
                            </div>

                            {/* Respaldo JSON */}
                            <div className="p-4 rounded-2xl bg-surface-subtle border border-border flex flex-col justify-between gap-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="p-2 rounded-xl bg-card border border-border text-primary">
                                            <FileJson className="w-4 h-4" />
                                        </span>
                                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-hover text-foreground-muted border border-border">
                                            Portátil
                                        </span>
                                    </div>
                                    <h4 className="text-sm font-bold text-foreground pt-1">
                                        Respaldo Estructural JSON
                                    </h4>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        Exportación rápida en formato JSON con usuarios, roles, permisos, representantes, citas y configuración.
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => onRequestExport("backup_json")}
                                    className="w-full text-xs border-border hover:bg-surface-hover"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    Descargar JSON (.json)
                                </Button>
                            </div>
                        </div>
                    </div>
                </SettingsSectionCard>

                {/* 2. Documentación y Reportes de Auditoría del Sistema */}
                <SettingsSectionCard
                    icon={ClipboardCheck}
                    title="Reportes y Documentación para Auditoría"
                    description="Genera evidencia técnica auditable del estado actual del sistema: inventario de tablas, matriz de roles/permisos, representantes, métricas y configuración vigente."
                    badge={
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent text-accent-foreground border border-border-strong">
                            Auditoría
                        </span>
                    }
                >
                    <div className="space-y-4">
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Todos los documentos de auditoría requieren confirmación de contraseña de desarrollador y excluyen cualquier hash o credencial sensible.
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                            {/* PDF */}
                            <div className="p-4 rounded-2xl bg-surface-subtle border border-border flex flex-col justify-between gap-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="p-2 rounded-xl bg-card border border-border text-destructive">
                                            <FileText className="w-4 h-4" />
                                        </span>
                                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-destructive-bg text-destructive border border-destructive-border">
                                            Oficial
                                        </span>
                                    </div>
                                    <h4 className="text-sm font-bold text-foreground pt-1">
                                        Informe Técnico PDF
                                    </h4>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        Documento formal paginado con cabecera UCE/UGD, indicadores, inventario de tablas, roles y parámetros vigentes.
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    onClick={() => onRequestExport("audit_pdf")}
                                    className="w-full text-xs"
                                >
                                    <FileText className="w-3.5 h-3.5" />
                                    Descargar Auditoría PDF
                                </Button>
                            </div>

                            {/* Excel */}
                            <div className="p-4 rounded-2xl bg-surface-subtle border border-border flex flex-col justify-between gap-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="p-2 rounded-xl bg-card border border-border text-success">
                                            <FileSpreadsheet className="w-4 h-4" />
                                        </span>
                                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-hover text-foreground-muted border border-border">
                                            Multi-hoja
                                        </span>
                                    </div>
                                    <h4 className="text-sm font-bold text-foreground pt-1">
                                        Libro Excel (.xlsx)
                                    </h4>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        Derivado tabular con hojas separadas para resumen, tablas, roles/permisos, representantes y configuración.
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => onRequestExport("audit_excel")}
                                    className="w-full text-xs border-border hover:bg-surface-hover"
                                >
                                    <FileSpreadsheet className="w-3.5 h-3.5" />
                                    Descargar Excel (.xlsx)
                                </Button>
                            </div>

                            {/* CSV */}
                            <div className="p-4 rounded-2xl bg-surface-subtle border border-border flex flex-col justify-between gap-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="p-2 rounded-xl bg-card border border-border text-primary">
                                            <FileType className="w-4 h-4" />
                                        </span>
                                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-hover text-foreground-muted border border-border">
                                            UTF-8
                                        </span>
                                    </div>
                                    <h4 className="text-sm font-bold text-foreground pt-1">
                                        Archivo Plano CSV
                                    </h4>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        Derivado estándar en texto plano UTF-8 ideal para ingestión en herramientas de auditoría o scripts externos.
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => onRequestExport("audit_csv")}
                                    className="w-full text-xs border-border hover:bg-surface-hover"
                                >
                                    <FileType className="w-3.5 h-3.5" />
                                    Descargar CSV (.csv)
                                </Button>
                            </div>
                        </div>
                    </div>
                </SettingsSectionCard>
            </div>

            {/* Modal Verificación Contraseña */}
            <Dialog open={isOpen} onOpenChange={(open) => !open && !downloadingBackup && onClose()}>
                <DialogContent className="sm:max-w-md bg-card border border-border rounded-3xl p-6 sm:p-7 shadow-2xl">
                    <DialogHeader className="space-y-3 pb-2 border-b border-border-subtle">
                        <div className="flex items-center gap-3">
                            <div className="p-3 rounded-2xl bg-accent border border-accent-border text-accent-foreground shadow-2xs shrink-0">
                                <Lock className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <DialogTitle className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                                    Verificación de Seguridad
                                </DialogTitle>
                                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                                    {currentMeta.description}
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="space-y-4 py-3">
                        <div className="px-3.5 py-2.5 rounded-xl bg-surface-subtle border border-border text-xs">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                                Exportación Seleccionada
                            </span>
                            <span className="font-semibold text-foreground">{currentMeta.title}</span>
                        </div>

                        <div className="bg-warning-bg p-3.5 rounded-2xl border border-warning-border flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                            <p className="text-xs text-warning leading-relaxed">
                                {currentMeta.warning}
                            </p>
                        </div>

                        {selectedAction === "backup_sql" && (
                            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-surface-subtle border border-border cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={includePasswordHashes}
                                    onChange={(e) => onIncludePasswordHashesChange(e.target.checked)}
                                    disabled={downloadingBackup}
                                    className="mt-0.5 rounded border-border text-primary focus:ring-primary cursor-pointer"
                                />
                                <span className="text-xs text-foreground leading-relaxed">
                                    <strong className="block">Incluir hashes de contraseña (bcrypt)</strong>
                                    <span className="text-[11px] text-muted-foreground">
                                        Recomendado para restauración 1:1 ante borrado accidental. Desmárcalo para entornos de prueba o recuperación post-incidente.
                                    </span>
                                </span>
                            </label>
                        )}

                        <SettingsField label="Contraseña de Desarrollador">
                            <input
                                type="password"
                                placeholder="Ingresa tu contraseña..."
                                value={adminPassword}
                                onChange={(e) => onPasswordChange(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && adminPassword && !downloadingBackup) {
                                        onSubmit();
                                    }
                                }}
                                className="w-full bg-card border border-input rounded-xl text-foreground p-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/25 transition-all"
                                autoFocus
                            />
                        </SettingsField>
                    </div>

                    <DialogFooter className="gap-2 pt-3 border-t border-border-subtle flex-col sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={downloadingBackup}
                            className="text-xs w-full sm:w-auto"
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            onClick={onSubmit}
                            disabled={downloadingBackup || !adminPassword}
                            className="text-xs w-full sm:w-auto"
                        >
                            {downloadingBackup ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Procesando...
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="w-3.5 h-3.5" /> {currentMeta.buttonLabel}
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
