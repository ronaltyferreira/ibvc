import { useEffect } from "react";
import { toast } from "sonner";

// Bump esta versão a cada deploy relevante para mostrar o aviso de "nova versão"
export const APP_VERSION = "1.0.2";
const STORAGE_KEY = "app_version";

export function useAppVersion() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      return;
    }

    if (stored && stored !== APP_VERSION) {
      toast("📲 Nova versão disponível!", {
        description: "Toque para atualizar agora.",
        duration: Infinity,
        action: {
          label: "Atualizar",
          onClick: () => {
            try {
              localStorage.setItem(STORAGE_KEY, APP_VERSION);
            } catch {
              /* noop */
            }
            window.location.reload();
          },
        },
      });
    }

    try {
      localStorage.setItem(STORAGE_KEY, APP_VERSION);
    } catch {
      /* noop */
    }
  }, []);
}
