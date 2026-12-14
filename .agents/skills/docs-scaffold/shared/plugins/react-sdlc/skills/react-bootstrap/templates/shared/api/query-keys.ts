// Query keys define cache ownership. Feature factories extend this convention without cross-feature imports.
export const queryKeys = {
  all: ['app'] as const,
  health: () => [...queryKeys.all, 'health'] as const,
};
