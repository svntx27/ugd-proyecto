"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface SettingsFieldProps {
    label: string;
    helperText?: string;
    meta?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}

export function SettingsField({
    label,
    helperText,
    meta,
    children,
    className,
}: SettingsFieldProps) {
    return (
        <div className={cn("space-y-1.5", className)}>
            <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-foreground-soft uppercase tracking-wider block">
                    {label}
                </label>
                {meta && <div className="shrink-0">{meta}</div>}
            </div>
            {children}
            {helperText && (
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {helperText}
                </p>
            )}
        </div>
    );
}
