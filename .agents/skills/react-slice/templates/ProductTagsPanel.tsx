// ProductTagsPanel.tsx — react-slice worked example: "Product Tags"
// DESTINATION: src/features/product-tags/components/ProductTagsPanel.tsx
//
// Terminal component of the slice: consumes the hooks, and never touches
// ProductTagDTO or a wire-format field. It renders all FIVE states, because
// skipping one is the most common defect in this layer:
//
//   loading (Skeleton) | empty (EmptyState) | error (ErrorState) | gated (PermissionGate) | loaded
//
// AN EMPTY LIST IS NOT AN ERROR. Rendering "failed to load" for a successful
// response with zero rows teaches users to distrust the app and hides the
// actual call to action. They are separate branches on purpose.
//
// EVERY WRITE AFFORDANCE GOES THROUGH PermissionGate, WITH REAL AUTHORITY:
//   * The caller passes `grants` (the session's resolved grants) and, when the
//     server returns them, record `capabilities`. A label alone grants nothing.
//   * Denied (grant absent)  -> write controls are not rendered
//   * View ('V')             -> controls render disabled with the reason visible
//   * Modify ('M' or 'F')    -> controls are enabled
//   * The add form sits inside a <fieldset>: a <form> has no disabled state, but a
//     disabled fieldset disables every descendant control. The submit handler
//     also checks canModify(), because the UI gate never replaces the server check.
import { useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { PermissionGate } from '@/shared/ui/PermissionGate';
import { canModify } from '@/shared/ui/access';
import type { AccessType, PermissionCapabilities } from '@/shared/ui/access';
import { useAddProductTag, useProductTags, useRemoveProductTag } from '../api/product-tags.queries';

/** The permission token this feature's writes require. Grants come from the session, not from here. */
export const PRODUCT_TAGS_PERMISSION = 'PRODUCT_TAGS';

interface ProductTagsPanelProps {
  productId: string;
  /** Resolved session grants, for example { PRODUCT_TAGS: 'M' }. Missing token = denied. */
  grants: Readonly<Record<string, AccessType>>;
  /** Optional server-returned record capabilities; they can only restrict the grant. */
  capabilities?: PermissionCapabilities;
}

export function ProductTagsPanel({ productId, grants, capabilities }: ProductTagsPanelProps): React.ReactElement {
  const [newTagCode, setNewTagCode] = useState('');
  const { data: tags, isPending, error, refetch } = useProductTags(productId);
  const addTag = useAddProductTag(productId);
  const removeTag = useRemoveProductTag(productId);
  const authority = { permission: PRODUCT_TAGS_PERMISSION, grants, capabilities };
  const mayModify = canModify(authority);

  // State 1: Loading — reserved geometry via Skeleton
  if (isPending) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  // State 2: Error — actionable failure; ErrorState offers Retry
  if (error) {
    return (
      <ErrorState
        error={error}
        title="Could not load tags"
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }

  // State 3 & 5: Empty vs Loaded; State 4: gated write affordances
  return (
    <section className="space-y-4 p-4 rounded-card bg-surface border border-border">
      {tags.length === 0 ? (
        <EmptyState
          title="No tags assigned"
          description="Tags help organize and filter products across the catalog."
        />
      ) : (
        <ul className="divide-y divide-border">
          {tags.map((tag) => (
            <li key={tag.id} className="flex items-center justify-between py-2">
              <span className="text-sm font-medium text-fg">{tag.tagLabel}</span>
              <PermissionGate {...authority} mode="write">
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${tag.tagLabel}`}
                  onClick={() => {
                    if (!mayModify) return;
                    removeTag.mutate({ tagId: tag.tagId });
                  }}
                  isLoading={removeTag.isPending && removeTag.variables?.tagId === tag.tagId}
                >
                  Remove
                </Button>
              </PermissionGate>
            </li>
          ))}
        </ul>
      )}

      {/* Write affordance: the fieldset carries the disabled state for the whole form. */}
      <PermissionGate {...authority} mode="write">
        <fieldset className="pt-2 border-t border-border">
          <legend className="sr-only">Add a tag</legend>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              // Submission guard: a disabled fieldset blocks user input, and this blocks
              // programmatic submits. The server still authorizes the request.
              if (!mayModify || addTag.isPending) return;
              const code = newTagCode.trim();
              if (code === '') return;
              addTag.mutate(
                { tagCode: code },
                {
                  onSuccess: () => {
                    setNewTagCode('');
                  },
                }
              );
            }}
          >
            <input
              className="flex-1 px-3 py-1.5 text-sm rounded-control bg-bg border border-border text-fg placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-primary/20"
              value={newTagCode}
              onChange={(e) => {
                setNewTagCode(e.target.value);
              }}
              placeholder="Tag code"
              aria-label="New tag code"
            />
            <Button type="submit" isLoading={addTag.isPending}>
              Add tag
            </Button>
          </form>
        </fieldset>
      </PermissionGate>

      {/* Mutation errors need their own surface: the query error branch has already returned. */}
      {addTag.error && (
        <ErrorState
          error={addTag.error}
          title="Could not add tag"
          className="p-4"
        />
      )}
      {removeTag.error && (
        <ErrorState
          error={removeTag.error}
          title="Could not remove tag"
          className="p-4"
        />
      )}
    </section>
  );
}
