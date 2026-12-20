import { useCallback, useState } from "react";

interface PaginationInfo {
  total?: number;
  totalItems?: number;
  lastPage?: number;
  totalPages?: number;
  currentPage?: number;
  perPage?: number;
}

/**
 * Hook para manejo de paginación
 * Reemplaza el código duplicado en 10+ páginas
 */
export function usePagination(initialPerPage: number = 50) {
  // Validar que initialPerPage esté en el rango permitido por el backend (10-100)
  const validInitialPerPage = Math.min(Math.max(initialPerPage, 10), 100);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPageInternal] = useState(validInitialPerPage);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Función segura para establecer perPage con validación
  const setPerPage = useCallback((value: number) => {
    const validValue = Math.min(Math.max(value, 10), 100);
    setPerPageInternal(validValue);
  }, []);

  const goToPage = useCallback((page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  }, [totalPages]);

  const nextPage = useCallback(() => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  }, [currentPage, totalPages]);

  const prevPage = useCallback(() => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  }, [currentPage]);

  const updatePagination = useCallback((pagination: PaginationInfo) => {
    const nextTotal =
      pagination.totalItems ?? pagination.total ?? totalItems ?? 0;
    const nextLastPage =
      pagination.totalPages ?? pagination.lastPage ?? totalPages ?? 1;

    setTotalItems(nextTotal);
    setTotalPages(nextLastPage);

    if (pagination.perPage) {
      // Validar que perPage esté en el rango 10-100
      const validPerPage = Math.min(Math.max(pagination.perPage, 10), 100);
      setPerPageInternal(validPerPage);
    }

    if (pagination.currentPage) {
      setCurrentPage(pagination.currentPage);
    }
  }, [totalItems, totalPages]);

  const reset = useCallback(() => {
    setCurrentPage(1);
    setTotalPages(1);
    setTotalItems(0);
  }, []);

  // Alias para compatibilidad con código existente
  const setPaginationData = useCallback((data: { total: number; lastPage: number }) => {
    updatePagination({ total: data.total, lastPage: data.lastPage });
  }, [updatePagination]);

  const paginationData = {
    total: totalItems,
    lastPage: totalPages,
  };

  return {
    currentPage,
    perPage,
    totalPages,
    totalItems,
    setCurrentPage,
    setPerPage,
    goToPage,
    nextPage,
    prevPage,
    updatePagination,
    setPaginationData,
    paginationData,
    reset,
  };
}
