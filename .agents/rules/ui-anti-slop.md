---
trigger: glob
globs: src/**/*.{tsx,ts,css}, index.html, tailwind.config.js
---

# Reglas anti-cliché de UI ("Anti-AI Slop")

Al crear o modificar interfaz en este proyecto, sigue obligatoriamente `DESIGN.md` y evita cualquier patrón típico de web "generada por IA":

## Prohibiciones estrictas
1. **Nada de gradientes en botones CTA** (`bg-gradient-to-r from-sky-500 to-indigo-600`, etc.). Usa un color sólido de marca (`bg-sky-600 hover:bg-sky-500` o `bg-amber-600 hover:bg-amber-500`).
2. **Nada de brillo neón ni efectos artificiales:** prohibido `shadow-glow`, halos de color saturado, barridos de brillo (`shine`), ni tarjetas de cristal (`backdrop-blur`) fuera de controles superpuestos al mapa.
3. **Nada de emojis como iconos ni banderas emoji:** usa `lucide-react` para iconos y `FlagIcon` (SVG) para banderas. No uses el icono `Sparkles` como adorno.
4. **Nada de jerga técnica ni nombres de competidores en textos de usuario:** nunca menciones `Supabase`, `localStorage`, `.env`, `Seterra` ni `StudyGe` en la UI.
5. **Nada de copy cliché con exclamaciones o Title Case inglés:** escribe español natural en estilo frase (`"Crear reto personalizado"`, no `"¡Crear Quiz Personalizado!"`).
6. **Nada de tamaños de texto ilegibles (`text-[8px]`..`text-[11px]`):** mínimo `text-xs` (`12px`), y usa `tabular-nums` en contadores, fechas y puntuaciones.
7. **Nada de quitar el foco de teclado ni el zoom:** conserva siempre `focus-visible` visible en controles e inputs, y añade `aria-label` a todos los botones de solo icono.
8. **Nada de estados engañosos:** no muestres mensajes de "no hay datos" mientras una petición sigue en curso ni `<Suspense fallback={null}>` en vistas completas.

## Antes de dar por terminado un cambio visual
- Comprueba contraste de texto secundario (usa `text-slate-400` o más claro sobre fondos oscuros).
- Comprueba que los modales tienen `role="dialog"`, `aria-modal="true"` y cierre con `Escape`.
- Respeta `prefers-reduced-motion`.
