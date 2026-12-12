"use client";

import React, { useState, useRef, useEffect } from "react";
import {
    Download,
    ChevronDown,
    FileSpreadsheet,
    TableProperties,
    FileText,
    FileType,
    Loader2,
} from "lucide-react";
import {
    REPORT_EXPORT_FORMATS,
    type ExportFormatId,
    type ExportFormatOption,
} from "@/lib/exporters";

export interface ReportExportDropdownProps {
    totalRecords: number;
    disabled?: boolean;
    exportingFormat: ExportFormatId | null;
    onExport: (format: ExportFormatId) => void;
    formats?: ExportFormatOption[];
    className?: string;
}

function getFormatIcon(id: ExportFormatId) {
    switch (id) {
        case "xlsx":
            return FileSpreadsheet;
        case "xlsx-padron":
            return TableProperties;
        case "csv":
            return FileType;
        case "pdf":
            return FileText;
    }
}

function getFormatAccentClass(id: ExportFormatId): string {
    switch (id) {
        case "xlsx":
            return "bg-success-bg text-success border-success-border";
        case "xlsx-padron":
            return "bg-gold-light text-gold border-gold-border";
        case "csv":
            return "bg-surface-subtle text-primary border-border";
        case "pdf":
            return "bg-destructive-bg text-destructive border-destructive-border";
    }
}

export function ReportExportDropdown({
    totalRecords,
    disabled = false,
    exportingFormat,
    onExport,
    formats = REPORT_EXPORT_FORMATS,
    className = "",
}: ReportExportDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const isBusy = exportingFormat !== null;
    const isDisabled = disabled || totalRecords === 0 || isBusy;

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        }
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        }
        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            document.addEventListener("keydown", handleKeyDown);
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    const handleSelect = (formatId: ExportFormatId) => {
        setIsOpen(false);
        onExport(formatId);
    };

    return (
        <div ref={dropdownRef} className={`relative inline-block ${className}`}>
            <button
                type="button"
                disabled={isDisabled}
                onClick={() => setIsOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={isOpen}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
                {isBusy ? (
                    <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Generando archivo...</span>
                    </>
                ) : (
                    <>
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Exportar Reporte</span>
                        <span className="text-[11px] font-bold bg-white/15 px-1.5 py-0.5 rounded-md tabular-nums">
                            {totalRecords}
                        </span>
                        <ChevronDown
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                                isOpen ? "rotate-180" : ""
                            }`}
                        />
                    </>
                )}
            </button>

            {isOpen && !isDisabled && (
                <div
                    role="menu"
                    className="absolute right-0 z-40 mt-2 w-full sm:w-80 rounded-2xl bg-card border border-border shadow-xl p-1.5 animate-in fade-in zoom-in-95 duration-150"
                >
                    <div className="px-3 py-2 border-b border-border-subtle mb-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                            Seleccionar formato de descarga
                        </p>
                        <p className="text-[11px] text-foreground-muted mt-0.5">
                            Se exportarán los <strong className="text-foreground">{totalRecords}</strong>{" "}
                            {totalRecords === 1 ? "registro filtrado" : "registros filtrados"}.
                        </p>
                    </div>

                    <div className="space-y-1">
                        {formats.map((fmt) => {
                            const Icon = getFormatIcon(fmt.id);
                            const accentClass = getFormatAccentClass(fmt.id);
                            return (
                                <button
                                    key={fmt.id}
                                    type="button"
                                    role="menuitem"
                                    onClick={() => handleSelect(fmt.id)}
                                    className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left hover:bg-surface-hover transition-colors cursor-pointer group"
                                >
                                    <div
                                        className={`p-2 rounded-xl border shrink-0 mt-0.5 ${accentClass}`}
                                    >
                                        <Icon className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs sm:text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                                                {fmt.label}
                                            </span>
                                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-surface-subtle border border-border text-foreground-muted shrink-0">
                                                {fmt.extension}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                                            {fmt.description}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
