"use client";

import { Alert, Button, Card } from "@/src/components/ui";
import { apiClient } from "@/src/lib/api-client";
import { useEffect, useState } from "react";

interface Libro {
  id: number;
  titulo: string;
  tipo?: "fisico" | "digital";
  autor: string;
  isbn: string;
  editorial: string;
  anio_publicacion: number;
  cantidad_disponible: number;
  disponible: boolean;
  cantidad_total: number;
  url_digital?: string | null;
  formato_digital?: string | null;
  categoria?: {
    id: number;
    nombre: string;
  };
}

interface Prestamo {
  id: number;
  libro_id: number;
  fecha_prestamo: string;
  fecha_devolucion: string | null;
  devuelto: boolean;
  estado: "pendiente" | "aprobado" | "rechazado";
  libro: Libro;
}

export default function BibliotecaEstudiantePage() {
  const [libros, setLibros] = useState<Libro[]>([]);
  const [misPrestamos, setMisPrestamos] = useState<Prestamo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategoria, setSelectedCategoria] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);

      const [librosData, prestamosData] = await Promise.all([
        apiClient.get<Libro[]>("/libros-disponibles", {
          params: { all: true },
        }),
        apiClient.get<Prestamo[]>("/mis-prestamos"),
      ]);

      const librosArray = Array.isArray(librosData) ? librosData : [];
      const prestamosArray = Array.isArray(prestamosData) ? prestamosData : [];

      setLibros(librosArray);
      setMisPrestamos(prestamosArray);
    } catch (err) {
      console.error("[Biblioteca] Error:", err);
      setError("Error al cargar los datos de la biblioteca");
    } finally {
      setLoading(false);
    }
  };

  const handleSolicitarPrestamo = async (libroId: number) => {
    try {
      setError(null);

      // Verificar si ya tiene un préstamo activo de este libro
      const prestamoActivo = misPrestamos.find(
        (p) =>
          p.libro_id === libroId && !p.devuelto && p.estado !== "rechazado",
      );

      if (prestamoActivo) {
        setError("Ya tienes un préstamo activo de este libro");
        return;
      }

      // Solicitar préstamo (endpoint protegido)
      await apiClient.post("/prestamos", {
        libro_id: libroId,
      });

      setSuccess(
        "Solicitud enviada. Espera la aprobación del bibliotecario antes de recoger el libro.",
      );
      fetchData(); // Recargar datos
    } catch (err: unknown) {
      console.error("[Biblioteca] Error al solicitar préstamo:", err);
      const apiErr = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const errorMessage =
        apiErr?.response?.data?.message ||
        apiErr?.message ||
        "Error al solicitar el préstamo. Contacta con la biblioteca.";
      setError(errorMessage);
    }
  };

  const librosFiltrados = libros.filter((libro) => {
    const matchesSearch =
      libro.titulo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      libro.autor?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      libro.isbn?.includes(searchTerm);
    const matchesCategoria =
      !selectedCategoria ||
      libro.categoria?.id.toString() === selectedCategoria;
    return matchesSearch && matchesCategoria;
  });

  // Extraer categorías únicas por ID
  const categorias = Array.from(
    new Map(
      libros
        .filter((l) => l.categoria)
        .map((l) => [l.categoria!.id, l.categoria!]),
    ).values(),
  );

  const prestamosActivos = misPrestamos.filter(
    (p) => !p.devuelto && p.estado !== "rechazado",
  );
  const prestamosHistoricos = misPrestamos.filter(
    (p) => p.devuelto || p.estado === "rechazado",
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Biblioteca Digital</h1>
        <p className="text-gray-600 mt-2">
          Consulta el catálogo y solicita préstamos de libros
        </p>
      </div>

      {error && (
        <Alert type="error" message={error} onClose={() => setError(null)} />
      )}
      {success && (
        <Alert
          type="success"
          message={success}
          onClose={() => setSuccess(null)}
        />
      )}

      {/* Mis Préstamos Activos */}
      {prestamosActivos.length > 0 && (
        <Card>
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Mis Préstamos Activos
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {prestamosActivos.map((prestamo) => (
              <div
                key={prestamo.id}
                className="border border-yellow-200 bg-yellow-50 rounded-lg p-4"
              >
                <h3 className="font-semibold text-gray-900">
                  {prestamo.libro.titulo}
                </h3>
                <p className="text-sm text-gray-600">
                  Autor: {prestamo.libro.autor}
                </p>
                <p className="text-sm text-gray-600">
                  Fecha de préstamo:{" "}
                  {new Date(prestamo.fecha_prestamo).toLocaleDateString(
                    "es-PE",
                  )}
                </p>
                <p className="text-sm font-semibold text-yellow-700">
                  Fecha de devolución:{" "}
                  {prestamo.fecha_devolucion
                    ? new Date(
                        `${prestamo.fecha_devolucion.split("T")[0]}T00:00:00`,
                      ).toLocaleDateString("es-PE")
                    : "Sin fecha límite"}
                </p>
                <div className="mt-2">
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold">
                    {prestamo.estado === "pendiente"
                      ? "Pendiente de aprobación"
                      : "Préstamo activo"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filtros */}
      <Card>
        <div className="flex flex-col md:flex-row gap-4">
          <input
            type="text"
            placeholder="Buscar por título, autor o ISBN..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={selectedCategoria}
            onChange={(e) => setSelectedCategoria(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todas las categorías</option>
            {categorias.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-2 text-sm text-gray-600">
          Mostrando {librosFiltrados.length} de {libros.length} libros
        </div>
      </Card>

      {/* Catálogo de Libros */}
      <Card>
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Catálogo de Libros
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {librosFiltrados.map((libro) => (
            <div
              key={libro.id}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <h3 className="font-semibold text-gray-900 text-lg mb-2 flex items-start justify-between gap-2">
                <span>{libro.titulo}</span>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold ${
                    libro.tipo === "digital"
                      ? "bg-sky-100 text-sky-800"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {libro.tipo === "digital" ? "Digital" : "Físico"}
                </span>
              </h3>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-medium">Autor:</span> {libro.autor}
              </p>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-medium">Editorial:</span>{" "}
                {libro.editorial}
              </p>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-medium">ISBN:</span> {libro.isbn}
              </p>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-medium">Año:</span>{" "}
                {libro.anio_publicacion}
              </p>
              {libro.categoria && (
                <p className="text-sm text-gray-600 mb-3">
                  <span className="font-medium">Categoría:</span>{" "}
                  {libro.categoria.nombre}
                </p>
              )}
              <div className="flex justify-end mt-4">
                {libro.tipo === "digital" ? (
                  libro.url_digital ? (
                    <a
                      href={libro.url_digital}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#04ADBF] rounded-lg hover:bg-[#038a9a] transition-colors"
                    >
                      Abrir libro
                      {libro.formato_digital
                        ? ` (${libro.formato_digital})`
                        : ""}
                    </a>
                  ) : (
                    <span className="px-4 py-2 text-sm font-medium text-gray-400 bg-gray-100 rounded-lg">
                      Enlace no disponible
                    </span>
                  )
                ) : libro.disponible && libro.cantidad_disponible > 0 ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleSolicitarPrestamo(libro.id)}
                  >
                    Solicitar
                  </Button>
                ) : (
                  <button
                    disabled
                    className="px-4 py-2 text-sm font-medium text-gray-400 bg-gray-100 rounded-lg cursor-not-allowed"
                  >
                    No disponible
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {librosFiltrados.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">
              No se encontraron libros con los filtros seleccionados
            </p>
          </div>
        )}
      </Card>

      {/* Historial de Préstamos */}
      {prestamosHistoricos.length > 0 && (
        <Card>
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Historial de Préstamos
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Libro
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Autor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Fecha Préstamo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Fecha Devolución
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Estado
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {prestamosHistoricos.map((prestamo) => (
                  <tr key={prestamo.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">
                        {prestamo.libro.titulo}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {prestamo.libro.autor}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(prestamo.fecha_prestamo).toLocaleDateString(
                        "es-PE",
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {prestamo.fecha_devolucion
                        ? new Date(
                            `${prestamo.fecha_devolucion.split("T")[0]}T00:00:00`,
                          ).toLocaleDateString("es-PE")
                        : "Sin fecha límite"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                        {prestamo.estado === "rechazado"
                          ? "Rechazado"
                          : "Devuelto"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
