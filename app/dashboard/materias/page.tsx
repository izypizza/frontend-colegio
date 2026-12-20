"use client";

import { Alert, Button, Card, Input, Modal, Table } from "@/src/components/ui";
import { materiaEstadoService, materiaService } from "@/src/lib/services";
import { Materia } from "@/src/types/models";
import { useCallback, useEffect, useState } from "react";
import { useErrorHandler } from "@/src/hooks/useErrorHandler";
import { useModalState } from "@/src/hooks/useModalState";
import { useFilteredData } from "@/src/hooks/useFilteredData";
import { PermissionGuard } from "@/src/components/auth";
import { usePermissions } from "@/src/hooks/usePermissions";

export default function MateriasPage() {
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ nombre: "" });

  // Hooks centralizados
  const permissions = usePermissions("materias");
  const { error, success, handleError, handleSuccess, setError, setSuccess } =
    useErrorHandler();
  const { isOpen, editingItem, openCreate, openEdit, close } =
    useModalState<Materia>();
  const {
    filteredData: materiasFiltradas,
    searchTerm,
    setSearchTerm,
  } = useFilteredData(materias, ["nombre"]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await materiaService.getAll();
      const materiasArray = Array.isArray(data) ? data : data?.data || [];
      setMaterias(materiasArray);
    } catch (err) {
      handleError(err, "Error al cargar las materias");
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleCreateClick = () => {
    openCreate();
    setFormData({ nombre: "" });
  };

  const handleEditClick = (item: Materia) => {
    if (materiaEnUso(item)) {
      setError(
        "Esta materia ya tiene asignaciones, horarios, notas o asistencias. Solo puedes activarla o desactivarla.",
      );
      return;
    }

    openEdit(item);
    setFormData({ nombre: item.nombre });
  };

  const usosDeMateria = (materia: Materia) =>
    (materia.asignaciones_count ?? 0) +
    (materia.horarios_count ?? 0) +
    (materia.calificaciones_count ?? 0) +
    (materia.asistencias_count ?? 0);

  const materiaEnUso = (materia?: Materia | null) =>
    Boolean(materia) && usosDeMateria(materia as Materia) > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingItem && materiaEnUso(editingItem)) {
      setError(
        "Esta materia ya tiene asignaciones, horarios, notas o asistencias. Solo puedes activarla o desactivarla.",
      );
      return;
    }

    try {
      if (editingItem) {
        await materiaService.update(editingItem.id, formData);
        handleSuccess("Materia actualizada correctamente");
      } else {
        await materiaService.create(formData);
        handleSuccess("Materia creada correctamente");
      }

      close();
      fetchData();
    } catch (err) {
      handleError(err, "Error al guardar la materia");
    }
  };

  const columns = [
    { key: "id", label: "ID" },
    { key: "nombre", label: "Nombre de la Materia" },
    {
      key: "activo",
      label: "Estado",
      render: (valor: unknown) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-semibold ${
            valor === false
              ? "bg-gray-100 text-gray-600"
              : "bg-green-100 text-green-700"
          }`}
        >
          {valor === false ? "Desactivada" : "Activa"}
        </span>
      ),
    },
    {
      key: "usos",
      label: "Uso",
      render: (_valor: unknown, materia: Materia) => {
        const usos = usosDeMateria(materia);

        return usos === 0 ? (
          <span className="text-xs text-gray-500">Sin uso</span>
        ) : (
          <span className="text-xs font-medium text-gray-700">
            {materia.asignaciones_count ?? 0} asignación(es) ·{" "}
            {materia.calificaciones_count ?? 0} nota(s)
          </span>
        );
      },
    },
  ];

  const alternarEstado = async (materia: Materia) => {
    try {
      const activar = materia.activo === false;
      const respuesta = await materiaEstadoService.cambiar(materia.id, activar);
      handleSuccess(respuesta?.message || "Estado actualizado");
      await fetchData();
    } catch (err) {
      handleError(err, "No se pudo cambiar el estado de la materia");
    }
  };

  return (
    <PermissionGuard
      requiredPermissions={["materias.view"]}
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
            <h1 className="text-2xl font-bold text-gray-800">Materias</h1>
            <p className="text-gray-600 mt-2">
              Gestión de materias del currículo
            </p>
          </div>
          {permissions.canCreate && (
            <Button variant="primary" onClick={handleCreateClick}>
              + Nueva Materia
            </Button>
          )}
        </div>

        {success && (
          <Alert
            type="success"
            message={success}
            onClose={() => setSuccess(null)}
          />
        )}

        {/* Filtro de búsqueda */}
        <Card>
          <div className="mb-4">
            <Input
              placeholder="Buscar materia..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="text-sm text-gray-600">
            Mostrando {materiasFiltradas.length} de {materias.length} materias
          </div>
        </Card>

        <Card>
          <Table
            columns={columns as never}
            data={materiasFiltradas}
            loading={loading}
            onEdit={permissions.canEdit ? handleEditClick : undefined}
            extraActions={
              permissions.canEdit
                ? (materia: Materia) => (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => alternarEstado(materia)}
                    >
                      {materia.activo === false ? "Activar" : "Desactivar"}
                    </Button>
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
          title={editingItem ? "Editar Materia" : "Nueva Materia"}
          size="md"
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
              label="Nombre de la Materia"
              value={formData.nombre}
              onChange={(e) =>
                setFormData({ ...formData, nombre: e.target.value })
              }
              required
              placeholder="Ej: Matemática, Comunicación..."
              disabled={Boolean(editingItem && materiaEnUso(editingItem))}
              helperText={
                editingItem && materiaEnUso(editingItem)
                  ? "La materia está en uso; solo puedes activarla o desactivarla desde la tabla."
                  : undefined
              }
              className="max-w-md"
            />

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
