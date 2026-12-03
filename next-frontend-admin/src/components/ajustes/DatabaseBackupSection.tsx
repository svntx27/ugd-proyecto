"use client";

import React from "react";
import { Database, Download, Lock, AlertTriangle, Loader2, CheckCircle2, ShieldCheck, FileJson } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { SettingsField } from "./SettingsField";

export interface DatabaseBackupSectionProps {
    isDeveloper: boolean;
    onOpenBackupModal: () => void;
    isOpen: boolean;
    onClose: () => void;
    adminPassword: string;
    onPasswordChange: (val: string) => void;
    onSubmit: () => void;
    downloadingBackup: boolean;
}

export function DatabaseBackupSection({
    isDeveloper,
    onOpenBackupModal,
    isOpen,
    onClose,
    adminPassword,
    onPasswordChange,
    onSubmit,
    downloadingBackup,
}: DatabaseBackupSectionProps) {
    if (!isDeveloper) return null;

    return (
        <>
            <div>
                <SettingsSectionCard
                    icon={Database}
                    title="Respaldo de Base de Datos"
                    description="Exportación estructural completa en formato JSON para auditoría y recuperación ante desastres."
                    badge={
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-light text-gold-text border border-gold-border">
                            Técnico
                        </span>
                    }
                >
                    <div className="space-y-6">
                        {/* Metadatos en lista limpia (sin cajas innecesarias) */}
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
                                    Formato
                                </dt>
                                <dd className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5">
                                    <FileJson className="w-3.5 h-3.5 text-primary shrink-0" />
                                    JSON Estructural
                                </dd>
                            </div>

                            <div className="space-y-1">
                                <dt className="text-[11px] font-medium text-muted-subtle uppercase tracking-wider">
                                    Seguridad
                                </dt>
                                <dd className="text-xs sm:text-sm font-semibold text-success flex items-center gap-1.5">
                                    <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" />
                                    Verificación Cifrada
                                </dd>
                            </div>
                        </dl>

                        {/* Fila de acción sobria */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
                                Esta exportación se ejecuta de forma inmediata y requiere confirmar tu contraseña de desarrollador. Incluye esquemas, citas y registros administrativos.
                            </p>

                            <Button
                                type="button"
                                onClick={onOpenBackupModal}
                                className="w-full sm:w-auto shrink-0 text-xs sm:text-sm"
                            >
                                <Download className="w-4 h-4" />
                                Descargar Respaldo JSON
                            </Button>
                        </div>
                    </div>
                </SettingsSectionCard>
            </div>

            {/* Modal Verificación Contraseña Backup */}
            <Dialog open={isOpen} onOpenChange={(open) => !open && !downloadingBackup && onClose()}>
                <DialogContent className="sm:max-w-md bg-card border border-border rounded-3xl p-6 sm:p-7 shadow-2xl">
                    <DialogHeader className="space-y-3 pb-2 border-b border-border-subtle">
                        <div className="flex items-center gap-3">
                            <div className="p-3 rounded-2xl bg-accent border border-accent-border text-accent-foreground shadow-2xs shrink-0">
                                <Lock className="w-6 h-6" />
                            </div>
                            <div>
                                <DialogTitle className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                                    Verificación de Seguridad
                                </DialogTitle>
                                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                                    Por protocolo técnico, confirma tu contraseña para descargar el respaldo de la base de datos.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="space-y-4 py-3">
                        <div className="bg-warning-bg p-3.5 rounded-2xl border border-warning-border flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                            <p className="text-xs text-warning leading-relaxed">
                                El archivo descargado contiene los esquemas, citas registradas y credenciales de usuario del sistema UGD.
                            </p>
                        </div>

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
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Verificando...
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirmar y Descargar JSON
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
