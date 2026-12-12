"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, LucideIcon } from "lucide-react";

export interface QuickCardItem {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    iconColor: string;
    allowedRoles: string[];
}

export interface QuickAccessCardsGridProps {
    cards: QuickCardItem[];
    userRole: string;
}

export function QuickAccessCardsGrid({ cards, userRole }: QuickAccessCardsGridProps) {
    const visibleCards = cards.filter(
        (card) => !userRole || card.allowedRoles.includes(userRole)
    );

    return (
        <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
                visibleCards.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
            } divide-y sm:divide-y-0 sm:divide-x divide-border`}
        >
            {visibleCards.map((card) => {
                const Icon = card.icon;
                return (
                    <Link
                        key={card.href}
                        href={card.href}
                        className="px-5 py-4 hover:bg-surface-subtle/60 transition-colors flex flex-col justify-between gap-2.5 group text-left"
                    >
                        <div className="flex items-center justify-between w-full">
                            <div
                                className={`p-2 rounded-lg border ${card.iconColor} transition-transform group-hover:scale-105`}
                            >
                                <Icon className="w-4 h-4" />
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-muted-subtle group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                                {card.title}
                            </h3>
                            <p className="text-xs font-normal text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                                {card.description}
                            </p>
                        </div>
                    </Link>
                );
            })}
        </div>
    );
}
