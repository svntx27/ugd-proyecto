"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type SettingsIconTone = "default" | "gold" | "success" | "warning" | "destructive";

const ICON_TONE_CLASSES: Record<SettingsIconTone, string> = {
    default: "text-primary",
    gold: "text-gold",
    success: "text-success",
    warning: "text-warning",
    destructive: "text-destructive",
};

export interface SettingsSectionCardProps {
    icon: LucideIcon;
    iconTone?: SettingsIconTone;
    title: string;
    description: string;
    badge?: React.ReactNode;
    headerAction?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}

export function SettingsSectionCard({
    icon: Icon,
    iconTone = "default",
    title,
    description,
    badge,
    headerAction,
    children,
    className,
}: SettingsSectionCardProps) {
    return (
        <section className={cn("py-6 first:pt-1 last:pb-1 space-y-5", className)}>
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                        <Icon className={cn("w-4 h-4 shrink-0", ICON_TONE_CLASSES[iconTone])} />
                        <h2 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                            {title}
                        </h2>
                        {badge}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        {description}
                    </p>
                </div>
                {headerAction && <div className="shrink-0 self-start sm:self-center">{headerAction}</div>}
            </header>

            <div>{children}</div>
        </section>
    );
}
