// DESTINATION: src/shared/ui/PermissionGate.tsx
// Applies explicit permission grants and server capabilities to one control or control group.
// It refuses to invent access or replace authorization at the API boundary.
//
// A <form> has no disabled state: disabling it leaves every input and submit button live.
// Gate a group of controls with a <fieldset> child (a disabled fieldset disables its
// descendant controls), and guard the submit handler with canModify() from ./access.
// A view-only <form> child fails closed: the gate shows the reason and omits the form.
import { cloneElement, useId, type ReactElement, type ReactNode } from 'react';
import { resolveAccess, type AccessRequest } from './access';
import { cn } from './cn';

export type { AccessType, PermissionCapabilities } from './access';

export interface PermissionGateProps extends AccessRequest {
  mode?: 'read' | 'write';
  children: ReactElement<{ disabled?: boolean; title?: string; 'aria-describedby'?: string }>;
  fallback?: ReactNode;
  /** @deprecated View-only writes always display their refusal reason. */
  showReason?: boolean;
  className?: string;
}

export function PermissionGate(props: PermissionGateProps): ReactNode {
  const { mode = 'write', children, fallback = null, capabilities, className } = props;
  const reasonId = useId();
  const access = resolveAccess(props);

  if (!access) return fallback;
  if (mode === 'read' || access !== 'V') return children;

  const reason = capabilities?.reason ?? 'View-only access: you do not have permission to modify this record.';
  const reasonNode = <span id={reasonId} className="text-sm text-fg-muted">{reason}</span>;

  if (children.type === 'form') {
    return <span className={cn('inline-flex items-center gap-2', className)}>{reasonNode}</span>;
  }

  const describedBy = [children.props['aria-describedby'], reasonId].filter(Boolean).join(' ');
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      {cloneElement(children, { disabled: true, title: reason, 'aria-describedby': describedBy })}
      {reasonNode}
    </span>
  );
}
