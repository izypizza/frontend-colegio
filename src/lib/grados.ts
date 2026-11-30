import type { Grado } from "@/src/types/models";

/**
 * Posición del grado en la trayectoria escolar. Permite comparar grados de
 * primaria y secundaria: 1° Primaria … 6° Primaria, 1° Secundaria …
 */
export const ordenDeGrado = (
  grado?: Pick<Grado, "nombre" | "nivel"> | null,
): number => {
  if (!grado) return Number.NEGATIVE_INFINITY;

  const nivel = (grado.nivel || "").toLowerCase() === "secundaria" ? 1 : 0;
  const coincidencia = (grado.nombre || "").match(/^\s*(\d+)/);
  const numero = coincidencia ? Number.parseInt(coincidencia[1], 10) : 0;

  return nivel * 100 + numero;
};

export const compararGrados = (
  a?: Pick<Grado, "nombre" | "nivel"> | null,
  b?: Pick<Grado, "nombre" | "nivel"> | null,
) => ordenDeGrado(a) - ordenDeGrado(b);

/**
 * Orden de una sección: A=1, B=2… o números. Devuelve null si el nombre no
 * es comparable (por ejemplo, "Única").
 */
export const ordenDeSeccion = (nombre?: string | null): number | null => {
  const texto = (nombre || "").trim().toUpperCase();

  if (/^[A-Z]$/.test(texto)) {
    return texto.charCodeAt(0) - 64;
  }

  if (/^\d+$/.test(texto)) {
    return Number.parseInt(texto, 10);
  }

  return null;
};

export const retrocedeSeccion = (
  seccionOrigen?: { nombre: string; grado_id?: number } | null,
  seccionDestino?: { nombre: string; grado_id?: number } | null,
): boolean => {
  if (!seccionOrigen || !seccionDestino) return false;
  if (seccionOrigen.grado_id !== seccionDestino.grado_id) return false;

  const origen = ordenDeSeccion(seccionOrigen.nombre);
  const destino = ordenDeSeccion(seccionDestino.nombre);

  return origen !== null && destino !== null && destino < origen;
};
