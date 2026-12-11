"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { lockBodyScroll, unlockBodyScroll } from "@/lib/body-scroll-lock"

interface SheetProps {
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Bloquea el cierre por Escape, clic en overlay o botón X (útil durante envíos/peticiones). */
  preventClose?: boolean;
  /** Permite desactivar el cierre al hacer clic fuera del panel lateral (default: true). */
  closeOnOverlayClick?: boolean;
}

interface SheetContextValue {
  isOpen: boolean;
  setIsOpen: (v: boolean) => void;
  preventClose: boolean;
  closeOnOverlayClick: boolean;
}

const SheetContext = React.createContext<SheetContextValue>({
  isOpen: false,
  setIsOpen: () => {},
  preventClose: false,
  closeOnOverlayClick: true,
});

function Sheet({
  children,
  open: controlledOpen,
  onOpenChange,
  preventClose = false,
  closeOnOverlayClick = true,
}: SheetProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;

  const handleSetOpen = React.useCallback((val: boolean) => {
    if (!val && preventClose) return;
    if (!isControlled) {
      setUncontrolledOpen(val);
    }
    onOpenChange?.(val);
  }, [isControlled, onOpenChange, preventClose]);

  React.useEffect(() => {
    if (!isOpen) return;

    lockBodyScroll();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !preventClose) {
        handleSetOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      unlockBodyScroll();
    };
  }, [isOpen, handleSetOpen, preventClose]);

  return (
    <SheetContext.Provider
      value={{ isOpen, setIsOpen: handleSetOpen, preventClose, closeOnOverlayClick }}
    >
      {children}
    </SheetContext.Provider>
  );
}

function SheetTrigger({ children }: { asChild?: boolean; children: React.ReactNode }) {
  const { setIsOpen } = React.useContext(SheetContext);
  return (
    <div onClick={() => setIsOpen(true)} className="inline-block cursor-pointer">
      {children}
    </div>
  );
}

const TRANSITION_MS = 180;

const SHEET_SIZE_CLASSES = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
} as const;

export type SheetSize = keyof typeof SHEET_SIZE_CLASSES;

interface SheetContentProps {
  className?: string;
  children: React.ReactNode;
  size?: SheetSize;
  /** Permite ocultar el botón X superior derecho cuando el contenido provee su propio control. */
  hideCloseButton?: boolean;
}

function SheetContent({
  className,
  children,
  size = "md",
  hideCloseButton = false,
}: SheetContentProps) {
  const { isOpen, setIsOpen, preventClose, closeOnOverlayClick } = React.useContext(SheetContext);
  const [shouldRender, setShouldRender] = React.useState(false);
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    let closeTimer: ReturnType<typeof setTimeout> | null = null;

    if (isOpen) {
      setShouldRender(true);
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    } else {
      setIsVisible(false);
      closeTimer = setTimeout(() => {
        setShouldRender(false);
      }, TRANSITION_MS);
    }

    return () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      if (closeTimer) clearTimeout(closeTimer);
    };
  }, [isOpen]);

  if (!shouldRender || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-50 flex justify-end",
        !isOpen && "pointer-events-none"
      )}
    >
      {/* Overlay ligero sin backdrop-blur para evitar repintados costosos en GPU */}
      <div
        onClick={() => {
          if (!preventClose && closeOnOverlayClick) setIsOpen(false);
        }}
        className={cn(
          "fixed inset-0 bg-foreground/35 transition-opacity duration-[180ms] ease-out motion-reduce:transition-none",
          isVisible ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Panel lateral con transición CSS pura (compositor nativo: opacity + transform) */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 w-full bg-card border-l border-border p-6 shadow-xl overflow-y-auto text-foreground flex flex-col h-full transition-[opacity,transform] duration-[180ms] ease-out motion-reduce:transition-none",
          SHEET_SIZE_CLASSES[size],
          isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-2",
          className
        )}
      >
        {!hideCloseButton && (
          <button
            type="button"
            disabled={preventClose}
            onClick={() => setIsOpen(false)}
            className={cn(
              "absolute top-4 right-4 text-muted-subtle hover:text-foreground p-1.5 rounded-xl hover:bg-surface-hover transition-colors",
              preventClose ? "opacity-40 cursor-not-allowed pointer-events-none" : "cursor-pointer"
            )}
            title="Cerrar"
            aria-label="Cerrar panel"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        {children}
      </div>
    </div>,
    document.body
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1.5 mb-4 pr-8 shrink-0", className)} {...props} />;
}

function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex-1 min-h-0 overflow-y-auto", className)} {...props} />;
}

function SheetTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 className={cn("text-foreground text-lg font-bold flex items-center gap-2", className)} {...props} />;
}

function SheetDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-xs text-muted-foreground", className)} {...props} />;
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-2 mt-auto shrink-0", className)} {...props} />;
}

export {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetTitle,
  SheetDescription,
  SheetFooter,
};
