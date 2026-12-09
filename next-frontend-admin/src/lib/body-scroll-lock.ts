let activeLocks = 0;
let originalBodyOverflow = "";

/**
 * Bloquea el scroll del documento de forma coordinada entre Dialogs y Sheets.
 * Solo restaura el overflow original cuando todas las superficies superpuestas se cierran.
 */
export function lockBodyScroll(): void {
  if (typeof document === "undefined") return;

  if (activeLocks === 0) {
    originalBodyOverflow = document.body.style.overflow || "";
    document.body.style.overflow = "hidden";
  }
  activeLocks += 1;
}

export function unlockBodyScroll(): void {
  if (typeof document === "undefined") return;

  activeLocks -= 1;
  if (activeLocks <= 0) {
    activeLocks = 0;
    document.body.style.overflow = originalBodyOverflow;
  }
}
