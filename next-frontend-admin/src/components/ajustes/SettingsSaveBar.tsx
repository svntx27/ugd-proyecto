"use client";

import React from "react";
import { RotateCcw, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface SettingsSaveBarProps {
    isDirty: boolean;
    changedCount: number;
    saving: boolean;
    onDiscard: () => void;
    onSave: () => void;
}

export function SettingsSaveBar({
    isDirty,
    changedCount,
    saving,
    onDiscard,
    onSave,
}: SettingsSaveBarProps) {
    if (!isDirty) return null;

    return (
        <div className="sticky bottom-4 z-10 pt-2">
            <div className="bg-card/95 backdrop-blur-md border border-border-strong rounded-2xl px-4 py-3 sm:px-5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                    <span className="relative flex h-2 w-2 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-gold" />
                    </span>
                    <p className="text-xs sm:text-sm font-semibold text-foreground truncate">
                        {changedCount === 1 ? "1 cambio sin guardar" : `${changedCount} cambios sin guardar`}
                    </p>
                </div>

                <div className="flex items-center gap-2 justify-end shrink-0">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onDiscard}
                        disabled={saving}
                        className="flex-1 sm:flex-initial"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Descartar
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        onClick={onSave}
                        disabled={saving}
                        className="flex-1 sm:flex-initial px-4"
                    >
                        {saving ? (
                            <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Guardando...
                            </>
                        ) : (
                            <>
                                <Save className="w-3.5 h-3.5" />
                                Guardar Ajustes
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
