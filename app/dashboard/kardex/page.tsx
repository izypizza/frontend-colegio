"use client";

import { PermissionGuard } from "@/src/components/auth";
import {
  Alert,
  Button,
  Card,
  Input,
  Modal,
  Pagination,
  Table,
} from "@/src/components/ui";
import { useErrorHandler } from "@/src/hooks/useErrorHandler";
import { usePermissions } from "@/src/hooks/usePermissions";
import {
  gradoService,
  kardexService,
} from "@/src/lib/services";
import { descargarBlob } from "@/src/lib/utils";
import { UserRole } from "@/src/types";
import {
  Grado,
  KardexData,
  KardexEstudianteResumen,
} from "@/src/types/models";
import { useCallback, useEffect, useState } from "react";

const ESTADOS = [
  { value: "activo", label: "Activo" },
  { value: "suspendido", label: "Suspendido" },
  { value: "egresado", label: "Egresado" },
];

const capitalizar = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

const formatearFecha = (fecha: string | null) => {
  if (!fecha) return "—";
  const [anio, mes, dia] = fecha.split("T")[0].split("-");
  return `${dia}/${mes}/${anio}`;
};

const claseEstado = (estado: string) => {
  if (estado === "activo") return "bg-green-100 text-green-800";
  if (estado === "suspendido") return "bg-amber-100 text-amber-800";
  return "bg-gray-100 text-gray-700";
};

export default function KardexPage() {
  const [estudiantes, setEstudiantes] = useState<KardexEstudianteResumen[]>([]);
  const [grados, setGrados] = useState<Grado[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [total, setTotal] = useState(0);
  const [ultimaPagina, setUltimaPagina] = useState(1);
  const [buscar, setBuscar] = useState("");
  const [buscarAplicado, setBuscarAplicado] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroGrado, setFiltroGrado] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [detalle, setDetalle] = useState<KardexData | null>(null);
  const [detalleLoading, setDetalleLoading] = useState(false);
  const [descargando, setDescargando] = useState<"excel" | "pdf" | null>(null);

  const permissions = usePermissions("kardex");
  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();

  useEffect(() => {
    const timeout = setTimeout(() => {
      setBuscarAplicado(buscar.trim());
      setPagina(1);
    }, 350);

    return () => clearTimeout(timeout);
  }, [buscar]);

  useEffect(() => {
    gradoService
      .getAll({ all: true })
      .then((data) => setGrados(Array.isArray(data) ? data : []))
      .catch((err) => handleError(err, "No se pudieron cargar los grados"));
  }, [handleError]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const respuesta = await kardexService.listar({
        page: pagina,
        per_page: porPagina,
        buscar: buscarAplicado || undefined,
        estado: filtroEstado || undefined,
        grado_id: filtroGrado ? Number(filtroGrado) : undefined,
      });

      setEstudiantes(respuesta.data ?? []);
      setTotal(respuesta.total ?? 0);
      setUltimaPagina(respuesta.last_page ?? 1);

      if (pagina > (respuesta.last_page ?? 1)) {
        setPagina(respuesta.last_page ?? 1);
      }
    } catch (err) {
      handleError(err, "No se pudo cargar el kardex estudiantil");
    } finally {
      setLoading(false);
    }
  }, [
    pagina,
    porPagina,
    buscarAplicado,
    filtroEstado,
    filtroGrado,
    handleError,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const abrirKardex = async (estudiante: KardexEstudianteResumen) => {
    setIsOpen(true);
    setDetalle(null);
    setDetalleLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const data = await kardexService.obtener(estudiante.id);
      setDetalle(data);
    } catch (err) {
      handleError(err, "No se pudo cargar el kardex del estudiante");
      setIsOpen(false);
    } finally {
      setDetalleLoading(false);
    }
  };

  const handleReporte = async (tipo: "excel" | "pdf") => {
    if (!detalle) return;

    try {
      setDescargando(tipo);
      const blob =
        tipo === "excel"
          ? await kardexService.exportarExcel(detalle.estudiante.id)
          : await kardexService.exportarPdf(detalle.estudiante.id);

      descargarBlob(
        blob,
        `kardex-${detalle.estudiante.dni || detalle.estudiante.id}.${tipo === "excel" ? "xlsx" : "pdf"}`,
      );
      handleSuccess(`Reporte ${tipo.toUpperCase()} generado.`);
    } catch (err) {
      handleError(err, "No se pudo generar el reporte del kardex.");
    } finally {
      setDescargando(null);
    }
  };

  const limpiarFiltros = () => {
    setBuscar("");
    setFiltroEstado("");
    setFiltroGrado("");
    setPagina(1);
  };

  const columnas = [
    {
      key: "nombre_completo",
      label: "Estudiante",
      render: (_value: unknown, item: KardexEstudianteResumen) => (
        <div className="max-w-xs">
          <p className="font-semibold text-gray-900 break-words">
            {item.nombre_completo ??
              `${item.apellido_paterno} ${item.apellido_materno}, ${item.nombres}`}
          </p>
          <p className="text-xs text-gray-500">DNI {item.dni}</p>
        </div>
      ),
    },
    {
      key: "codigo",
      label: "Código",
      render: (_value: unknown, item: KardexEstudianteResumen) => (
        <span className="text-gray-700">{item.codigo ?? `EST-${item.id}`}</span>
      ),
    },
    {
      key: "seccion",
      label: "Grado / sección",
      render: (_value: unknown, item: KardexEstudianteResumen) => (
        <div className="text-sm">
          <p className="text-gray-800">
            {item.seccion?.grado?.nombre ?? "Sin grado"}
          </p>
          <p className="text-xs text-gray-500">
            {item.seccion?.nombre ?? "Sin sección"}
          </p>
        </div>
      ),
    },
    {
      key: "estado",
      label: "Estado",
      render: (_value: unknown, item: KardexEstudianteResumen) => (
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${claseEstado(item.estado)}`}
        >
          {capitalizar(item.estado)}
        </span>
      ),
    },
  ];

  return (
    <PermissionGuard
      requiredPermissions={["kardex.view"]}
      fallback={
        <div className="p-6">
          <Alert
            type="error"
            message="No tiene permisos para acceder a esta página."
          />
        </div>
      }
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Kardex estudiantil
          </h1>
          <p className="mt-2 text-gray-600">
            Historial académico consolidado: matrículas, calificaciones y
            asistencias por estudiante.
          </p>
        </div>

        {success && (
          <Alert
            type="success"
            message={success}
            onClose={() => setSuccess(null)}
          />
        )}

        {error && !isOpen && (
          <Alert type="error" message={error} onClose={() => setError(null)} />
        )}

        <Card>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[1fr_180px_200px_auto] xl:items-end">
            <Input
              placeholder="Buscar por nombre, apellido o DNI..."
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              aria-label="Buscar estudiante"
            />
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Grado
              </label>
              <select
                value={filtroGrado}
                onChange={(e) => {
                  setFiltroGrado(e.target.value);
                  setPagina(1);
                }}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50"
              >
                <option value="">Todos los grados</option>
                {grados.map((grado) => (
                  <option key={grado.id} value={grado.id}>
                    {grado.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Estado
              </label>
              <select
                value={filtroEstado}
                onChange={(e) => {
                  setFiltroEstado(e.target.value);
                  setPagina(1);
                }}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 font-medium focus:border-[#04ADBF] focus:outline-none focus:ring-2 focus:ring-[#04ADBF]/50"
              >
                <option value="">Todos los estados</option>
                {ESTADOS.map((estado) => (
                  <option key={estado.value} value={estado.value}>
                    {estado.label}
                  </option>
                ))}
              </select>
            </div>
            <Button variant="ghost" onClick={limpiarFiltros}>
              Limpiar
            </Button>
          </div>
          <div className="mt-4 text-sm text-gray-600">
            {total === 0
              ? "No hay estudiantes que coincidan con los filtros."
              : `Mostrando ${estudiantes.length} de ${total} estudiantes.`}
          </div>
        </Card>

        <Card padding="none">
          <Table
            columns={columnas}
            data={estudiantes}
            loading={loading}
            sortable={false}
            filtrable={false}
            extraActions={(item: KardexEstudianteResumen) =>
              permissions.canView ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => abrirKardex(item)}
                >
                  Ver kardex
                </Button>
              ) : undefined
            }
          />
          {total > 0 && (
            <Pagination
              currentPage={pagina}
              lastPage={ultimaPagina}
              total={total}
              perPage={porPagina}
              onPageChange={setPagina}
              onPerPageChange={(nuevoPorPagina) => {
                setPorPagina(nuevoPorPagina);
                setPagina(1);
              }}
            />
          )}
        </Card>

        <Modal
          isOpen={isOpen}
          onClose={() => {
            setIsOpen(false);
            setDetalle(null);
            setError(null);
          }}
          title="Kardex estudiantil"
          size="xl"
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => handleReporte("excel")}
                isLoading={descargando === "excel"}
                disabled={!detalle || descargando !== null}
              >
                Excel
              </Button>
              <Button
                variant="outline"
                onClick={() => handleReporte("pdf")}
                isLoading={descargando === "pdf"}
                disabled={!detalle || descargando !== null}
              >
                PDF
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setIsOpen(false);
                  setDetalle(null);
                  setError(null);
                }}
              >
                Cerrar
              </Button>
            </div>
          }
        >
          {error && (
            <Alert
              type="error"
              message={error}
              onClose={() => setError(null)}
            />
          )}

          {detalleLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[#04ADBF]" />
            </div>
          )}

          {!detalleLoading && detalle && (
            <div className="space-y-6">
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 break-words">
                      {detalle.estudiante.nombre_completo}
                    </h3>
                    <p className="mt-1 text-sm text-gray-600">
                      DNI {detalle.estudiante.dni} · {detalle.estudiante.codigo}
                    </p>
                    <p className="text-sm text-gray-600">
                      {detalle.estudiante.seccion?.grado?.nombre ??
                        "Sin grado"}{" "}
                      {detalle.estudiante.seccion?.nombre ?? ""}
                    </p>
                  </div>
                  <span
                    className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${claseEstado(detalle.estudiante.estado)}`}
                  >
                    {capitalizar(detalle.estudiante.estado)}
                  </span>
                </div>
                <div className="mt-3 space-y-1 text-sm text-gray-600">
                  <p>
                    <span className="font-semibold text-gray-700">
                      Apoderado(s):
                    </span>{" "}
                    {detalle.estudiante.apoderados.length === 0
                      ? "Sin apoderado registrado"
                      : detalle.estudiante.apoderados
                          .map(
                            (apoderado) =>
                              `${apoderado.nombre_completo}${
                                apoderado.parentesco
                                  ? ` (${apoderado.parentesco})`
                                  : ""
                              }`,
                          )
                          .join(" · ")}
                  </p>
                  <p>
                    <span className="font-semibold text-gray-700">
                      Nacimiento:
                    </span>{" "}
                    {formatearFecha(detalle.estudiante.fecha_nacimiento)}
                    {detalle.estudiante.telefono
                      ? ` · Teléfono: ${detalle.estudiante.telefono}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Card padding="sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Promedio general
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#04ADBF]">
                    {detalle.resumen.promedio_general ?? "—"}
                  </p>
                </Card>
                <Card padding="sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Años registrados
                  </p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {detalle.resumen.anios}
                  </p>
                </Card>
                <Card padding="sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Asistencias
                  </p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {detalle.resumen.total_asistencias}
                  </p>
                </Card>
                <Card padding="sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Faltas
                  </p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {detalle.resumen.total_faltas}
                  </p>
                </Card>
              </div>

              <section>
                <h4 className="mb-2 text-sm font-bold uppercase tracking-wide text-gray-700">
                  Historial de matrículas
                </h4>
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">
                          Año
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">
                          Grado
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">
                          Sección
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">
                          Estado
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">
                          Tipo
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">
                          Fecha
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {detalle.matriculas.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-3 py-4 text-center text-gray-500"
                          >
                            Sin matrículas registradas.
                          </td>
                        </tr>
                      ) : (
                        detalle.matriculas.map((matricula) => (
                          <tr key={matricula.id}>
                            <td className="px-3 py-2 text-gray-800">
                              {matricula.anio ?? "—"}
                            </td>
                            <td className="px-3 py-2 text-gray-700">
                              {matricula.grado ?? "—"}
                            </td>
                            <td className="px-3 py-2 text-gray-700">
                              {matricula.seccion ?? "—"}
                            </td>
                            <td className="px-3 py-2 text-gray-700">
                              {capitalizar(matricula.estado)}
                            </td>
                            <td className="px-3 py-2 text-gray-700">
                              {capitalizar(
                                matricula.tipo.replace(/_/g, " "),
                              )}
                            </td>
                            <td className="px-3 py-2 text-gray-700">
                              {formatearFecha(matricula.fecha_matricula)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section>
                <h4 className="mb-2 text-sm font-bold uppercase tracking-wide text-gray-700">
                  Calificaciones
                </h4>
                {detalle.calificaciones.length === 0 ? (
                  <Alert
                    type="info"
                    message="Sin calificaciones registradas."
                  />
                ) : (
                  <div className="space-y-5">
                    {detalle.calificaciones.map((anio) => (
                      <div key={anio.anio} className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h5 className="font-semibold text-gray-800">
                            Año {anio.anio}
                          </h5>
                          <span className="text-sm text-gray-500">
                            Promedio: {anio.promedio ?? "—"}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {anio.periodos.map((periodo) => (
                            <div
                              key={periodo.periodo_id}
                              className="overflow-hidden rounded-lg border border-gray-200"
                            >
                              <div className="flex items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2">
                                <span className="text-sm font-semibold text-gray-700">
                                  {periodo.periodo}
                                </span>
                                <span className="text-xs text-gray-500">
                                  Prom. {periodo.promedio ?? "—"}
                                </span>
                              </div>
                              <table className="w-full text-sm">
                                <tbody>
                                  {periodo.materias.map((materia, index) => (
                                    <tr
                                      key={`${materia.materia_id}-${index}`}
                                      className="border-b border-gray-100 last:border-0"
                                    >
                                      <td className="px-3 py-1.5 text-gray-700">
                                        {materia.materia}
                                      </td>
                                      <td className="px-3 py-1.5 text-right font-semibold text-gray-800">
                                        {materia.nota ?? "—"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section>
                <h4 className="mb-2 text-sm font-bold uppercase tracking-wide text-gray-700">
                  Asistencias
                </h4>
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">
                          Año
                        </th>
                        <th className="px-3 py-2 text-right font-semibold text-gray-600">
                          Total
                        </th>
                        <th className="px-3 py-2 text-right font-semibold text-gray-600">
                          Presentes
                        </th>
                        <th className="px-3 py-2 text-right font-semibold text-gray-600">
                          Ausentes
                        </th>
                        <th className="px-3 py-2 text-right font-semibold text-gray-600">
                          Tardes
                        </th>
                        <th className="px-3 py-2 text-right font-semibold text-gray-600">
                          Justificadas
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {detalle.asistencias.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-3 py-4 text-center text-gray-500"
                          >
                            Sin asistencias registradas.
                          </td>
                        </tr>
                      ) : (
                        detalle.asistencias.map((asistencia) => (
                          <tr key={asistencia.anio}>
                            <td className="px-3 py-2 text-gray-800">
                              {asistencia.anio}
                            </td>
                            <td className="px-3 py-2 text-right text-gray-700">
                              {asistencia.total}
                            </td>
                            <td className="px-3 py-2 text-right text-gray-700">
                              {asistencia.presentes}
                            </td>
                            <td className="px-3 py-2 text-right text-gray-700">
                              {asistencia.ausentes}
                            </td>
                            <td className="px-3 py-2 text-right text-gray-700">
                              {asistencia.tardes}
                            </td>
                            <td className="px-3 py-2 text-right text-gray-700">
                              {asistencia.justificadas}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <p className="text-right text-xs text-gray-500">
                Generado el {detalle.generado_en}
              </p>
            </div>
          )}
        </Modal>
      </div>
    </PermissionGuard>
  );
}
