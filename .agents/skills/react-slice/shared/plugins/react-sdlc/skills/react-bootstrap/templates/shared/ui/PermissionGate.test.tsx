// Exercises authorization decisions and the visible reason for disabled writes.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PermissionGate } from './PermissionGate';

describe('PermissionGate', () => {
  it('hides controls when authority is absent', () => {
    render(<PermissionGate><button type="button">Save</button></PermissionGate>);
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('does not grant access from a permission label alone', () => {
    render(<PermissionGate permission="ITEMS"><button type="button">Save</button></PermissionGate>);
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('ignores inherited object properties when resolving grants', () => {
    render(
      <PermissionGate permission="toString" grants={{}}><button type="button">Save</button></PermissionGate>,
    );
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('does not treat an empty requirement list as authority', () => {
    render(<PermissionGate permission={[]} grants={{}}><button type="button">Save</button></PermissionGate>);
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('requires every requested grant and shows the supplied denial fallback', () => {
    render(
      <PermissionGate permission={['ITEMS', 'APPROVALS']} grants={{ ITEMS: 'M' }} fallback={<p>Unavailable</p>}>
        <button type="button">Save</button>
      </PermissionGate>,
    );
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
  });

  it('disables a view-only write and connects its visible reason', () => {
    render(
      <PermissionGate permission="ITEMS" grants={{ ITEMS: 'V' }}>
        <button type="button">Save</button>
      </PermissionGate>,
    );
    const control = screen.getByRole('button', { name: 'Save' });
    expect(control).toBeDisabled();
    expect(control).toHaveAccessibleDescription('View-only access: you do not have permission to modify this record.');
    expect(screen.getByText(/View-only access:/)).toBeVisible();
  });

  it('allows read controls with a view grant', () => {
    render(
      <PermissionGate accessType="V" mode="read"><button type="button">Inspect</button></PermissionGate>,
    );
    expect(screen.getByRole('button', { name: 'Inspect' })).toBeEnabled();
  });

  it.each(['M', 'F'] as const)('allows explicit %s access', (accessType) => {
    render(<PermissionGate accessType={accessType}><button type="button">Save</button></PermissionGate>);
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('allows modification when every required group grants it', () => {
    render(
      <PermissionGate permission={['ITEMS', 'APPROVALS']} grants={{ ITEMS: 'M', APPROVALS: 'F' }}>
        <button type="button">Save</button>
      </PermissionGate>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('uses explicit server capabilities without inventing a group requirement', () => {
    render(
      <PermissionGate capabilities={{ canRead: true, canWrite: true }}>
        <button type="button">Save</button>
      </PermissionGate>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('lets server capabilities restrict a modify grant with a visible reason', () => {
    render(
      <PermissionGate permission="ITEMS" grants={{ ITEMS: 'M' }} capabilities={{ canRead: true, canWrite: false, reason: 'This record is closed.' }}>
        <button type="button">Save</button>
      </PermissionGate>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByText('This record is closed.')).toBeVisible();
  });

  it('cannot use capabilities to bypass a missing required group', () => {
    render(
      <PermissionGate permission="ITEMS" grants={{}} capabilities={{ canRead: true, canWrite: true }}>
        <button type="button">Save</button>
      </PermissionGate>,
    );
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('hides controls when the server denies reading', () => {
    render(
      <PermissionGate accessType="M" capabilities={{ canRead: false, canWrite: true }}>
        <button type="button">Save</button>
      </PermissionGate>,
    );
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('disables every control inside a view-only fieldset', () => {
    render(
      <PermissionGate permission="ITEMS" grants={{ ITEMS: 'V' }}>
        <fieldset>
          <legend>Add item</legend>
          <form>
            <input aria-label="Code" />
            <button type="submit">Add</button>
          </form>
        </fieldset>
      </PermissionGate>,
    );
    expect(screen.getByRole('group', { name: 'Add item' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Code' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
    expect(screen.getByText(/View-only access:/)).toBeVisible();
  });

  it('fails closed for a view-only form child because a form cannot be disabled', () => {
    render(
      <PermissionGate permission="ITEMS" grants={{ ITEMS: 'V' }}>
        <form aria-label="Add item">
          <input aria-label="Code" />
          <button type="submit">Add</button>
        </form>
      </PermissionGate>,
    );
    expect(screen.queryByRole('textbox', { name: 'Code' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
    expect(screen.getByText(/View-only access:/)).toBeVisible();
  });
});
