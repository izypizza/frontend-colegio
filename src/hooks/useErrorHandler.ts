import { useCallback, useState } from "react";
import { useToast } from "@/src/contexts/ToastContext";

const obtenerMensajeDeValidacion = (errores: unknown): string | null => {
  if (!errores || typeof errores !== "object") {
    return null;
  }

  for (const lista of Object.values(errores as Record<string, unknown>)) {
    if (Array.isArray(lista)) {
      const primero = lista.find(
        (mensaje) => typeof mensaje === "string" && mensaje.trim() !== "",
      );
      if (typeof primero === "string") {
        return primero;
      }
    }

    if (typeof lista === "string" && lista.trim() !== "") {
      return lista;
    }
  }

  return null;
};

/**
 * Hook para manejo centralizado de errores y mensajes de éxito.
 * Mantiene el Alert inline de cada página y además dispara un toast global
 * para que el aviso sea visible aunque el usuario esté dentro de un modal.
 */
export function useErrorHandler() {
  const { showToast } = useToast();
  const [error, setErrorState] = useState<string | null>(null);
  const [success, setSuccessState] = useState<string | null>(null);

  const setError = useCallback(
    (mensaje: string | null) => {
      setErrorState(mensaje);
      if (mensaje) {
        showToast("error", mensaje);
      }
    },
    [showToast],
  );

  const setSuccess = useCallback(
    (mensaje: string | null) => {
      setSuccessState(mensaje);
      if (mensaje) {
        showToast("success", mensaje);
      }
    },
    [showToast],
  );

  const handleError = useCallback(
    (err: unknown, defaultMessage: string = "Ha ocurrido un error") => {
      const error = err as {
        response?: {
          data?: { errors?: unknown; message?: string };
        };
        message?: string;
      };

      console.error(error);
      const message =
        obtenerMensajeDeValidacion(error?.response?.data?.errors) ||
        error?.response?.data?.message ||
        error?.message ||
        defaultMessage;
      setErrorState(message);
      setSuccessState(null);
      showToast("error", message);
    },
    [showToast],
  );

  const handleSuccess = useCallback(
    (message: string, callback?: () => void) => {
      setSuccessState(message);
      setErrorState(null);
      showToast("success", message);
      if (callback) {
        callback();
      }
    },
    [showToast],
  );

  const clearMessages = useCallback(() => {
    setErrorState(null);
    setSuccessState(null);
  }, []);

  return {
    error,
    success,
    handleError,
    handleSuccess,
    clearMessages,
    setError,
    setSuccess,
  };
}
