"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ToastContainer } from "@/src/components/ui/Toast";

export type ToastType = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showToast: (type: ToastType, message: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => undefined,
});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const ultimo = useRef<{ type: ToastType; message: string; at: number } | null>(
    null,
  );

  const showToast = useCallback((type: ToastType, message: string) => {
    const texto = message?.trim();
    if (!texto) return;

    const ahora = Date.now();

    // Evita repetir el mismo aviso cuando varias capas lo disparan a la vez.
    if (
      ultimo.current &&
      ultimo.current.type === type &&
      ultimo.current.message === texto &&
      ahora - ultimo.current.at < 1500
    ) {
      return;
    }

    ultimo.current = { type, message: texto, at: ahora };

    const id = `${ahora}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((previos) => [...previos.slice(-3), { id, type, message: texto }]);
  }, []);

  const cerrar = useCallback((id: string) => {
    setToasts((previos) => previos.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <ToastContainer toasts={toasts} onClose={cerrar} />
    </ToastContext.Provider>
  );
}
