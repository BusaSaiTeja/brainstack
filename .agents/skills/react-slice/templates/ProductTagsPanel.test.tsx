// ProductTagsPanel.test.tsx — react-slice worked example: "Product Tags"
// DESTINATION: src/features/product-tags/components/__tests__/ProductTagsPanel.test.tsx
//
// Proves the three access outcomes for every write affordance: denied hides,
// view disables with a visible reason, modify enables. The hooks are replaced so
// the test exercises the component's access wiring, not the network.
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccessType } from '@/shared/ui/access';
import { PRODUCT_TAGS_PERMISSION, ProductTagsPanel } from '../ProductTagsPanel';

const mocks = vi.hoisted(() => ({ add: vi.fn(), remove: vi.fn() }));

vi.mock('../../api/product-tags.queries', () => ({
  useProductTags: () => ({
    data: [{ id: '7', tagId: 7, tagCode: 'FEATURED', tagLabel: 'Featured', createdBy: 1, createdByName: 'A', createdAt: '2026-01-01T00:00:00Z' }],
    isPending: false,
    error: null,
    refetch: vi.fn(),
  }),
  useAddProductTag: () => ({ mutate: mocks.add, isPending: false, error: null }),
  useRemoveProductTag: () => ({ mutate: mocks.remove, isPending: false, error: null, variables: undefined }),
}));

const grants = (access: AccessType): Readonly<Record<string, AccessType>> =>
  access ? { [PRODUCT_TAGS_PERMISSION]: access } : {};

describe('ProductTagsPanel access', () => {
  beforeEach(() => {
    mocks.add.mockReset();
    mocks.remove.mockReset();
  });

  it('denied: renders the data but no write control', () => {
    render(<ProductTagsPanel productId="p1" grants={grants(null)} />);
    expect(screen.getByText('Featured')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove Featured' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'New tag code' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add tag' })).not.toBeInTheDocument();
  });

  it('view: disables every write control, shows the reason, and refuses a forced submit', () => {
    render(<ProductTagsPanel productId="p1" grants={grants('V')} />);
    expect(screen.getByRole('button', { name: 'Remove Featured' })).toBeDisabled();
    const input = screen.getByRole('textbox', { name: 'New tag code' });
    expect(input).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add tag' })).toBeDisabled();
    expect(screen.getAllByText(/View-only access:/).length).toBeGreaterThan(0);

    // A programmatic submit bypasses disabled controls; the handler guard must still refuse it.
    fireEvent.change(input, { target: { value: 'NEW' } });
    const form = input.closest('form');
    expect(form).not.toBeNull();
    fireEvent.submit(form as HTMLFormElement);
    expect(mocks.add).not.toHaveBeenCalled();
  });

  it('view from server capabilities restricts a modify grant', () => {
    render(
      <ProductTagsPanel
        productId="p1"
        grants={grants('M')}
        capabilities={{ canRead: true, canWrite: false, reason: 'This product is archived.' }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Add tag' })).toBeDisabled();
    expect(screen.getAllByText('This product is archived.').length).toBeGreaterThan(0);
  });

  it('modify: enables writes and submits the trimmed code', async () => {
    const user = userEvent.setup();
    render(<ProductTagsPanel productId="p1" grants={grants('M')} />);
    await user.type(screen.getByRole('textbox', { name: 'New tag code' }), '  NEW  ');
    await user.click(screen.getByRole('button', { name: 'Add tag' }));
    expect(mocks.add).toHaveBeenCalledWith({ tagCode: 'NEW' }, expect.any(Object));
    await user.click(screen.getByRole('button', { name: 'Remove Featured' }));
    expect(mocks.remove).toHaveBeenCalledWith({ tagId: 7 });
  });
});
