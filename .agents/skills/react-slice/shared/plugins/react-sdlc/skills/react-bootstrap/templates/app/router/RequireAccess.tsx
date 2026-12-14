// Apply resolved capabilities before mounting a protected route. This does not establish identity or server authorization.
import type { ReactElement, ReactNode } from 'react';
import { PermissionGate } from '@/shared/ui/PermissionGate';
import type { PermissionGateProps } from '@/shared/ui/PermissionGate';

type RequireAccessProps = Pick<PermissionGateProps, 'permission' | 'grants' | 'accessType' | 'capabilities'> & {
  children: ReactElement;
  fallback?: ReactNode;
};

export function RequireAccess({ children, fallback, ...authority }: RequireAccessProps): ReactNode {
  return (
    <PermissionGate
      {...authority}
      mode="read"
      fallback={fallback ?? <section role="status" className="p-6 text-fg-muted">Access is unavailable for this page.</section>}
    >
      <>{children}</>
    </PermissionGate>
  );
}
