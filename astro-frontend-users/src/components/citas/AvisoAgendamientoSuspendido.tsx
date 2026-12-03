/** Aviso cuando la UGD suspende el agendamiento (system_status = "offline"). */
import { AlertTriangle } from 'lucide-react';

export const AvisoAgendamientoSuspendido = () => (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-status-warning-border bg-status-warning-bg p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-status-warning" />
        <div>
            <p className="text-sm font-semibold text-status-warning-text">Agendamiento suspendido temporalmente</p>
            <p className="mt-0.5 text-sm text-status-warning-text">
                La UGD suspendió el agendamiento de citas presenciales. No es posible confirmar turnos por ahora; tus citas ya agendadas se mantienen.
            </p>
        </div>
    </div>
);
