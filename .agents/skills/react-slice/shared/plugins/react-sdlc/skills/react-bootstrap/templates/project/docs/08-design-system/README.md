# Design System

Semantic tokens and shared primitives establish the starter's visual vocabulary.
Product brand, density, and component acceptance criteria remain reviewable decisions.

| Chapter | Responsibility |
| --- | --- |
| [Tokens](tokens.md) | Values, semantic roles, naming, and merge registration |
| [Components](components.md) | Primitive responsibilities, variants, and ownership |
| [Templates](templates.md) | List, dashboard, record, form, and matrix composition |
| [Accessibility](accessibility.md) | Focus, keyboard, labels, contrast, and motion |
| [Governance](governance.md) | Contribution checks, drift evidence, and acceptance |

Inspect current source to establish which primitives exist.
Keep business authorization and requests outside generic visual primitives.

## Living component examples

The optional Storybook profile adds component stories, documentation, and an accessibility inspection panel.
Generate a new project with `--with-storybook`, install dependencies, and run `npm run storybook`.
Use `npm run storybook:build` to build the catalog into `dist/storybook`.
The application build clears `dist`; run the catalog build afterward when both outputs are needed.
The default project does not contain Storybook or those commands.

Document each shared component's supported variants, disabled and loading states where relevant, keyboard behavior, and accessibility expectations.
Keep stories and tokens next to the implemented components; link to the deployed catalog here if the team publishes one.
The accessibility panel supports review; it does not replace keyboard, screen-reader, or contrast checks.
