# Components

Shared UI primitives own visual behavior and accessible interaction, not feature data or backend policy.
Read each module's ownership comment before changing its responsibility.
Promote a feature component when real reuse or a documented shared requirement justifies it.

| Concern | Required behavior |
| --- | --- |
| Button | Accessible name, disabled and pending states, keyboard activation, clear focus |
| Loading indication | Honest progress without misleading sample content |
| Empty state | Explain absence and provide a relevant action where available |
| Error state | Explain failure and retry when the owning request permits it |
| Permission gate | Reflect supplied capabilities and explain permitted but disabled actions |

Document implemented variants and consumers beside their owner.
Do not create a registry claiming unimplemented components exist.
Custom dialogs and menus need focus entry, keyboard operation, dismissal, and focus return rules.
