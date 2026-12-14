import { describe, expect, it } from 'vitest';
import { cn } from './cn';
describe('semantic utility merging', () => {
  it('retains caption size alongside foreground color', () => {
    expect(cn('text-caption', 'text-fg-muted')).toBe('text-caption text-fg-muted');
  });
  it('lets callers replace a custom shadow without dropping its color', () => {
    expect(cn('shadow-card', 'shadow-lg', 'shadow-danger')).toBe('shadow-lg shadow-danger');
  });
});
