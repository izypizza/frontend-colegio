"use client";

import { Alert, Button, Card, Input, Modal, Table } from "@/src/components/ui";
import { periodoAcademicoService } from "@/src/lib/services";
import { PeriodoAcademico } from "@/src/types/models";
import { useCallback, useEffect, useState } from "react";
import { useErrorHandler } from "@/src/hooks/useErrorHandler";
import { useModalState } from "@/src/hooks/useModalState";
import { useFilteredData } from "@/src/hooks/useFilteredData";
import { usePermissions } from "@/src/hooks/usePermissions";
import { PermissionGuard } from "@/src/components/auth";

export default function PeriodosPage() {
  const [periodos, setPeriodos] = useState<PeriodoAcademico[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    nombre: "",
    anio: "",
    fecha_inicio: "",
    fecha_fin: "",
  });
  const [filterAnio, setFilterAnio] = useState("");

  // Hooks personalizados
  const permissions = usePermissions("periodos");
  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();
  const { isOpen, editingItem, openCreate, openEdit, close } =
    useModalState<PeriodoAcademico>();
  const {
    filteredData: periodosFiltrados,
    searchTerm,
    setSearchTerm,
  } = useFilteredData(periodos, (periodo, term) =>
    periodo.nombre.toLowerCase().includes(term.toLowerCase()),
  );

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await periodoAcademicoService.getAll();
      const periodosArray = Array.isArray(data) ? data : data?.data || [];
      setPeriodos(periodosArray);
    } catch (err) {
      handleError(err, "Error al cargar los periodos");
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleCreate = () => {
    setFormData({ nombre: "", anio: "", fecha_inicio: "", fecha_fin: "" });
    openCreate();
  };

  const handleEdit = (item: PeriodoAcademico) => {
    setFormData({
      nombre: item.nombre,
      anio: item.anio.toString(),
      fecha_inicio: item.fecha_inicio ? item.fecha_inicio.split("T")[0] : "",
      fecha_fin: item.fecha_fin ? item.fecha_fin.split("T")[0] : "",
    });
    openEdit(item);
  };

  const handleActivar = async (item: PeriodoAcademico) => {
    if (
      !confirm(
        `¿Activar "${item.nombre}"? Se desactivará el periodo que esté activo en este momento.`,
      )
    ) {
      return;
    }

    try {
      const respuesta = await periodoAcademicoService.activar(item.id);
      handleSuccess(respuesta.message || "Periodo activado correctamente");
      fetchData();
    } catch (err) {
      handleError(err, "No se pudo activar el periodo");
    }
  };

  const handleGenerarAnio = async () => {
    const anioTexto = window.prompt(
      "¿Para qué año deseas generar los cuatro bimestres?",
      new Date().getFullYear().toString(),
    );

    if (!anioTexto) return;

    const anio = Number(anioTexto);

    if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
      setError("Ingresa un año válido entre 2000 y 2100.");
      return;
    }

    try {
      const respuesta = await periodoAcademicoService.generarAnio(anio);
      handleSuccess(respuesta.message || `Periodos de ${anio} creados.`);
      fetchData();
    } catch (err) {
      handleError(err, "No se pudieron generar los periodos");
    }
  };

  const periodoConDatos = (item?: PeriodoAcademico | null) =>
    Boolean(item) &&
    ((item!.calificaciones_count ?? 0) + (item!.asignaciones_count ?? 0) > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const data = {
        nombre: formData.nombre,
        anio: parseInt(formData.anio),
        fecha_inicio: formData.fecha_inicio || null,
        fecha_fin: formData.fecha_fin || null,
      };

      if (editingItem) {
        await periodoAcademicoService.update(editingItem.id, data);
        handleSuccess("Periodo actualizado correctamente");
      } else {
        await periodoAcademicoService.create(data);
        handleSuccess("Periodo creado correctamente");
      }

      close();
      fetchData();
    } catch (err) {
      handleError(err, "Error al guardar el periodo");
    }
  };

  // Filtrado adicional por año
  const periodosFiltradosCompletos = periodosFiltrados.filter((periodo) => {
    const matchesAnio = !filterAnio || periodo.anio?.toString() === filterAnio;
    return matchesAnio;
  });

  // Obtener años únicos
  const aniosUnicos = Array.from(new Set(periodos.map((p) => p.anio))).sort(
    (a, b) => b - a,
  );

  const columns = [
    { key: "id", label: "ID" },
    { key: "nombre", label: "Nombre" },
    { key: "anio", label: "Año" },
    {
      key: "fecha_inicio",
      label: "Fecha Inicio",
      render: (value: unknown) =>
        value
          ? new Date(
              `${String(value).split("T")[0]}T00:00:00`,
            ).toLocaleDateString("es-PE")
          : "Sin fecha",
    },
    {
      key: "fecha_fin",
      label: "Fecha Fin",
      render: (value: unknown) =>
        value
          ? new Date(
              `${String(value).split("T")[0]}T00:00:00`,
            ).toLocaleDateString("es-PE")
          : "Sin fecha",
    },
    {
      key: "estado",
      label: "Estado",
      render: (_value: unknown, item: PeriodoAcademico) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold ${
            item.estado === "activo"
              ? "bg-green-100 text-green-800"
              : "bg-gray-100 text-gray-700"
          }`}
        >
          {item.estado === "activo" ? "Activo" : "Inactivo"}
        </span>
      ),
    },
  ];

  return (
    <PermissionGuard
      requiredPermissions={["periodos.view"]}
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Periodos Académicos
            </h1>
            <p className="text-gray-600 mt-2">Gestión de periodos académicos</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {permissions.canCreate && (
              <Button variant="secondary" onClick={handleGenerarAnio}>
                Generar año
              </Button>
            )}
            {permissions.canCreate && (
              <Button variant="primary" onClick={handleCreate}>
                + Agregar Periodo
              </Button>
            )}
          </div>
        </div>

        {success && (
          <Alert
            type="success"
            message={success}
            onClose={() => setSuccess(null)}
          />
        )}

        {/* Filtros de búsqueda */}
        <Card>
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <Input
              placeholder="Buscar periodo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1"
            />
            <select
              value={filterAnio}
              onChange={(e) => setFilterAnio(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todos los años</option>
              {aniosUnicos.map((anio) => (
                <option key={anio} value={anio}>
                  {anio}
                </option>
              ))}
            </select>
          </div>
          <div className="text-sm text-gray-600">
            Mostrando {periodosFiltradosCompletos.length} de {periodos.length}{" "}
            periodos
          </div>
        </Card>

        <Card>
          <Table
            columns={columns}
            data={periodosFiltradosCompletos}
            loading={loading}
            onEdit={permissions.canEdit ? handleEdit : undefined}
            extraActions={
              permissions.canEdit
                ? (item: PeriodoAcademico) =>
                    item.estado !== "activo" ? (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => handleActivar(item)}
                      >
                        Activar
                      </Button>
                    ) : (
                      <span className="px-2 py-1 text-xs text-gray-500">
                        En curso
                      </span>
                    )
                : undefined
            }
          />
        </Card>

        <Modal
          isOpen={isOpen}
          onClose={() => {
            close();
            setError(null);
          }}
          title={editingItem ? "Editar Periodo" : "Nuevo Periodo"}
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert
                type="error"
                message={error}
                onClose={() => setError(null)}
              />
            )}
            <Input
              label="Nombre"
              value={formData.nombre}
              onChange={(e) =>
                setFormData({ ...formData, nombre: e.target.value })
              }
              placeholder="Ejemplo: Primer Trimestre, Segundo Bimestre"
              required
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Año"
                type="number"
                value={formData.anio}
                onChange={(e) =>
                  setFormData({ ...formData, anio: e.target.value })
                }
                placeholder="2024"
                required
                disabled={Boolean(editingItem && periodoConDatos(editingItem))}
                helperText={
                  editingItem && periodoConDatos(editingItem)
                    ? "El año no se puede cambiar porque el período ya tiene notas o asignaciones."
                    : undefined
                }
              />
              <Input
                label="Fecha Inicio"
                type="date"
                value={formData.fecha_inicio}
                onChange={(e) =>
                  setFormData({ ...formData, fecha_inicio: e.target.value })
                }
                required={Boolean(formData.fecha_fin)}
              />
              <Input
                label="Fecha Fin"
                type="date"
                value={formData.fecha_fin}
                onChange={(e) =>
                  setFormData({ ...formData, fecha_fin: e.target.value })
                }
                required={Boolean(formData.fecha_inicio)}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" type="button" onClick={close}>
                Cancelar
              </Button>
              <Button variant="primary" type="submit">
                {editingItem ? "Actualizar" : "Guardar"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </PermissionGuard>
  );
}
