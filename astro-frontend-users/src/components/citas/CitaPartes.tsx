/** Piezas pequeñas de cada cita en "Mis citas": estado, indicadores (acuerdos, grupal) y acciones. */
import React from 'react';
import { ChevronRight, Trash2, Users } from 'lucide-react';
import { esAcompanante, esCitaGrupal, estadoCita, formatearFechaCita, type CitaConRepresentante } from '../../lib/citas';

export const EstadoCitaTexto: React.FC<{ estado?: string }> = ({ estado }) => {
    const { label, punto } = estadoCita(estado);
    return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-text-body">
            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${punto}`} />
            {label}
        </span>
    );
};

export const IndicadorAcuerdos: React.FC = () => (
    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-status-success-border bg-status-success-bg px-2 py-0.5 text-[11px] font-medium text-status-success-text">
        Con acuerdos
    </span>
);

export const IndicadorGrupal: React.FC<{ cita: CitaConRepresentante }> = ({ cita }) => {
    if (!esCitaGrupal(cita)) return null;
    const acompanante = esAcompanante(cita);
    const totalAcompanantes = cita.participants?.length || 0;
    const texto = acompanante ? 'Reunión grupal (Acompañante)' : `Grupal (+${totalAcompanantes})`;

    return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-gold/40 bg-gold-light/60 px-2 py-0.5 text-[11px] font-medium text-primary">
            <Users className="h-3 w-3 shrink-0" aria-hidden />
            {texto}
        </span>
    );
};

export const EnlaceDetalle: React.FC<{ cita: CitaConRepresentante; className?: string }> = ({ cita, className = '' }) => (
    <a
        href={`/citas/${cita.id}`}
        aria-label={`Ver el detalle de la cita del ${formatearFechaCita(cita.fecha)} a las ${cita.hora_inicio}`}
        className={`inline-flex items-center gap-1 whitespace-nowrap rounded text-sm font-medium text-primary transition-colors hover:text-gold-text focus:outline-none ${className}`}
    >
        Ver detalle
        <ChevronRight className="h-4 w-4" />
    </a>
);

export const BotonCancelar: React.FC<{ cita: CitaConRepresentante; onCancelar: (id: number) => void }> = ({ cita, onCancelar }) => (
    <button
        type="button"
        onClick={() => onCancelar(cita.id)}
        className="cursor-pointer rounded p-2 text-muted transition-colors hover:text-status-danger focus:outline-none focus:ring-2 focus:ring-gold"
        aria-label={`Cancelar la cita del ${formatearFechaCita(cita.fecha)} a las ${cita.hora_inicio}`}
    >
        <Trash2 className="h-4 w-4" />
    </button>
);
