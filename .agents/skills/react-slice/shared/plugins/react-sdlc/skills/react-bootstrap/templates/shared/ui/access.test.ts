// Exercises the access interpreter shared by PermissionGate and submission guards.
import { describe, expect, it } from 'vitest';
import { canModify, resolveAccess } from './access';

describe('resolveAccess', () => {
  it('denies when no authority is supplied or only a label is supplied', () => {
    expect(resolveAccess({})).toBeNull();
    expect(resolveAccess({ permission: 'ITEMS' })).toBeNull();
    expect(resolveAccess({ permission: [], grants: {} })).toBeNull();
  });

  it('lets every source restrict and none widen', () => {
    expect(resolveAccess({ permission: 'ITEMS', grants: { ITEMS: 'M' } })).toBe('M');
    expect(resolveAccess({ permission: 'ITEMS', grants: { ITEMS: 'M' }, accessType: 'V' })).toBe('V');
    expect(resolveAccess({ permission: 'ITEMS', grants: { ITEMS: 'V' }, capabilities: { canRead: true, canWrite: true } })).toBe('V');
    expect(resolveAccess({ permission: 'ITEMS', grants: {}, capabilities: { canRead: true, canWrite: true } })).toBeNull();
  });
});

describe('canModify', () => {
  it('is true only for modify or full access', () => {
    expect(canModify({ permission: 'ITEMS', grants: { ITEMS: 'M' } })).toBe(true);
    expect(canModify({ accessType: 'F' })).toBe(true);
    expect(canModify({ permission: 'ITEMS', grants: { ITEMS: 'V' } })).toBe(false);
    expect(canModify({ permission: 'ITEMS' })).toBe(false);
  });
});
