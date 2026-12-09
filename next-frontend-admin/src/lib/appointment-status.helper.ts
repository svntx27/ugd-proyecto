export interface AppointmentStatusMeta {
    code: 'ACTIVE' | 'COMPLETED';
    label: string;
    badgeClass: string;
    borderClass: string;
    dotClass: string;
    timeBoxClass: string;
    timeTextClass: string;
}

export function getAppointmentStatusMeta(estado?: string): AppointmentStatusMeta {
    const raw = (estado || '').toLowerCase().trim();

    if (
        raw === 'completed' ||
        raw === 'completada' ||
        raw === 'finalizada' ||
        raw === 'expired' ||
        raw === 'expirada'
    ) {
        return {
            code: 'COMPLETED',
            label: 'Finalizada',
            badgeClass: 'bg-info-bg text-info border-info-border',
            borderClass: 'border-l-info-dot',
            dotClass: 'bg-info-dot',
            timeBoxClass: 'bg-info-bg border-info-border',
            timeTextClass: 'text-info'
        };
    }

    // Default: Activa / Confirmada
    return {
        code: 'ACTIVE',
        label: 'Confirmada',
        badgeClass: 'bg-success-bg text-success border-success-border',
        borderClass: 'border-l-primary',
        dotClass: 'bg-primary',
        timeBoxClass: 'bg-accent border-border-strong',
        timeTextClass: 'text-primary'
    };
}
