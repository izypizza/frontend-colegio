import { useAuth } from '@/src/features/auth';

export type PermissionAction = 'view' | 'create' | 'update' | 'delete';

/**
 * Hook para verificar los permisos efectivos del usuario.
 * Los permisos provienen del rol asignado en la base de datos.
 */
export const usePermissions = (module: string) => {
  const { user } = useAuth();

  const hasPermission = (action: PermissionAction): boolean => {
    if (!user) return false;

    return user.permisos?.[module]?.includes(action) ?? false;
  };

  /**
   * Verifica múltiples permisos a la vez
   */
  const hasAnyPermission = (actions: PermissionAction[]): boolean => {
    return actions.some(action => hasPermission(action));
  };

  /**
   * Verifica que tenga todos los permisos
   */
  const hasAllPermissions = (actions: PermissionAction[]): boolean => {
    return actions.every(action => hasPermission(action));
  };

  return {
    canView: hasPermission('view'),
    canCreate: hasPermission('create'),
    canEdit: hasPermission('update'),
    canDelete: hasPermission('delete'),
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  };
};
