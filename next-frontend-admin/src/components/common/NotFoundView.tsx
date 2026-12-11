import Link from "next/link";
import { Compass, GraduationCap, Home } from "lucide-react";

export function NotFoundView() {
    return (
        <main
            aria-labelledby="not-found-title"
            className="fixed inset-0 z-[100] bg-background overflow-y-auto flex items-center justify-center px-6 py-12"
        >
            <article className="w-full max-w-lg space-y-8">
                <p className="inline-flex items-center gap-2.5 text-sm font-bold text-foreground">
                    <span className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-2xs">
                        <GraduationCap className="w-4 h-4 text-gold" aria-hidden="true" />
                    </span>
                    <span>UGD Admin · UCE</span>
                </p>

                <header className="space-y-4">
                    <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
                        <Compass className="w-4 h-4 text-gold" aria-hidden="true" />
                        <span>Error 404 · Página no encontrada</span>
                    </p>

                    <h1
                        id="not-found-title"
                        className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground"
                    >
                        Esta página no existe
                    </h1>

                    <p className="text-sm sm:text-base text-foreground-muted leading-relaxed">
                        La ruta que intentas consultar fue movida, eliminada o no corresponde a un
                        módulo activo del panel administrativo de la Unidad de Gestión de
                        Doctorados.
                    </p>
                </header>

                <hr className="border-border" />

                <nav aria-label="Acción principal">
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-semibold px-5 py-2.5 text-sm transition-colors shadow-2xs"
                    >
                        <Home className="w-4 h-4" aria-hidden="true" />
                        <span>Volver al Inicio</span>
                    </Link>
                </nav>
            </article>
        </main>
    );
}
