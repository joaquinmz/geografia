# AGENTS.md — Instrucciones del proyecto Geografía e Historia

Este repositorio contiene **Geografía e Historia**, una PWA educativa con React 19, TypeScript, Vite, Tailwind CSS 3.4, MapLibre GL y Supabase opcional, más un pipeline de datos históricos en `scripts/history/`.

## Guías obligatorias
- **Diseño e interfaz:** lee [DESIGN.md](./DESIGN.md) y sigue [.agents/rules/ui-anti-slop.md](./.agents/rules/ui-anti-slop.md) antes de crear o editar cualquier componente visual.
- **Coordinación Antigravity + Claude Code:** sigue [.agents/rules/claude-code-delegation.md](./.agents/rules/claude-code-delegation.md) y la skill `delegate-claude-code` (Antigravity planifica, revisa código, valida y genera imágenes/assets; Claude Code ejecuta implementaciones y refactors complejos con la suscripción del usuario).
- **Skills de diseño instaladas:** consulta `.agents/skills/` (por ejemplo `frontend-design`, `impeccable`, `web-design-guidelines`) al rediseñar pantallas o auditar accesibilidad.
- **Revisión de cambios:** tras cambios relevantes, valida con `npx tsc -b --noEmit` (o `npm run build`) y, si se toca `scripts/history/`, ejecuta `npm run history:test`.

## Convenciones técnicas
- Tailwind está en **v3.4** (`tailwind.config.js`). No introducir sintaxis exclusiva de Tailwind v4 ni `shadcn@latest` sin migrar.
- Todas las banderas se renderizan como SVG mediante `src/components/FlagIcon.tsx` (`flag-icons`), nunca con emojis regionales.
- No exponer nombres de competidores ni detalles de infraestructura (`Supabase`, `localStorage`, `.env`) en textos visibles al usuario final.
