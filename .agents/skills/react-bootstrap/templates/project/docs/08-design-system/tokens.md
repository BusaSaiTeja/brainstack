# Tokens

`src/styles/tokens.css` is the sole source of raw colors in application styles.
Features and shared UI consume semantic roles such as surface, foreground, primary action, border, and focus.
Keep source values, derived scales, and semantic roles distinct when extending the theme.

Name tokens by role rather than page, brand instance, or literal value.
Use readable foregrounds for content; reserve deliberately low-contrast values for decoration or disabled states.
Document text, spacing, radius, shadow, stacking, and motion roles when adding them.

Custom `--text-*` and `--shadow-*` tokens must match `src/shared/ui/cn.ts` class groups.
Otherwise class merging can discard intended size or elevation without a type error.
Run `npm run check:tokens` after token changes and verify representative class combinations.

GAP — the design owner must approve brand roles, contrast pairings, density, and supported themes.
Automated token checks cover only implemented assertions; inspect rendered states too.
