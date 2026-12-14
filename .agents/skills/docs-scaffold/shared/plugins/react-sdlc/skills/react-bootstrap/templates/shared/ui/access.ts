// DESTINATION: src/shared/ui/access.ts
// The one access interpreter for UI gates and submission guards.
// It combines explicit grants, record access, and server capabilities; each source can only restrict.
// It never grants access from a label alone and never replaces server authorization.

/** M = Modify, V = View; F remains accepted for existing Full grants. */
export type AccessType = 'M' | 'F' | 'V' | null;

export interface PermissionCapabilities {
  canRead: boolean;
  canWrite: boolean;
  reason?: string;
}

export interface AccessRequest {
  /** All listed tokens must exist in grants. An empty list grants nothing. */
  permission?: string | readonly string[];
  grants?: Readonly<Record<string, AccessType>>;
  /** Explicit record access. When combined with grants, both must permit it. */
  accessType?: AccessType;
  /** Server-returned capabilities can further restrict an existing grant. */
  capabilities?: PermissionCapabilities;
}

function restrictAccess(current: AccessType, restriction: AccessType): AccessType {
  if (!current || !restriction) return null;
  return current === 'V' || restriction === 'V' ? 'V' : 'M';
}

/** Resolves the effective access. No supplied authority resolves to null (denied). */
export function resolveAccess({ permission, grants, accessType, capabilities }: AccessRequest): AccessType {
  let resolved: AccessType = null;
  let hasAuthority = false;

  if (permission !== undefined) {
    const required = typeof permission === 'string' ? [permission] : permission;
    resolved = required.length > 0 ? 'M' : null;
    for (const token of required) {
      const grant = grants && Object.hasOwn(grants, token) ? grants[token] ?? null : null;
      resolved = restrictAccess(resolved, grant);
    }
    hasAuthority = true;
  }

  if (accessType !== undefined) {
    resolved = hasAuthority ? restrictAccess(resolved, accessType) : accessType;
    hasAuthority = true;
  }

  if (capabilities !== undefined) {
    const capabilityAccess = capabilities.canRead ? (capabilities.canWrite ? 'M' : 'V') : null;
    resolved = hasAuthority ? restrictAccess(resolved, capabilityAccess) : capabilityAccess;
  }

  return resolved;
}

/** Submission guard: true only for modify access. Use it in handlers next to a gated control. */
export function canModify(request: AccessRequest): boolean {
  const access = resolveAccess(request);
  return access === 'M' || access === 'F';
}
