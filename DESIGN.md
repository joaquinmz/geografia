# DESIGN.md — Identidad visual de Geografía e Historia

Este documento define las decisiones de diseño de la aplicación **Geografía e Historia** (Atlas interactivo 3D, retos de geografía y clases documentales de historia). Toda modificación de interfaz debe seguir estas pautas.

## 1. Dirección estética: Atlas Editorial Nocturno

La app es un **atlas y documental educativo**, no un panel SaaS genérico ni una landing "cyber/AI".

- **Atmósfera:** cartografía nocturna sobria (azul marino profundo como superficie base, tinta clara cálida/neutra para legibilidad, acentos con propósito por sección).
- **Un único elemento protagonista por pantalla:** el globo 3D o la escena documental. La interfaz flotante debe ser discreta y dejar respirar el mapa.
- **Tono de voz:** claro, cercano y adulto/juvenil en español natural (sin signos de exclamación innecesarios, sin *Title Case* inglés en español, sin mencionar tecnologías internas como Supabase/localStorage ni competidores como Seterra/StudyGe).

## 2. Tipografía

Cargada localmente mediante `@fontsource` (nunca depender solo de `system-ui` ni dejar `Inter` sin cargar):

- **Títulos y cabeceras editoriales (`font-serif` / `font-display`):** `Fraunces` (o `Source Serif 4`), especialmente en el menú principal, Historia, fichas de lugar y lecciones documentales.
- **Interfaz y lectura (`font-sans`):** `IBM Plex Sans` (legible, técnica y cartográfica).
- **Números, años, cronómetros y puntuaciones:** usar siempre `tabular-nums` (`font-variant-numeric: tabular-nums`) para evitar saltos de ancho.
- **Tamaño mínimo legible:** `12px` (`text-xs`). Evitar `text-[8px]`, `text-[9px]`, `text-[10px]` y `text-[11px]` en textos interactivos o informativos.

## 3. Paleta y tokens semánticos

Definidos en `tailwind.config.js` y variables CSS en `src/index.css`:

- **Superficies:**
  - `surface-base` (`#07111f`): fondo de página y lienzo.
  - `surface-raised` (`#0d1b2e`): tarjetas, modales y hojas.
  - `surface-overlay` (`rgba(11, 23, 40, 0.90)`): paneles flotantes únicamente sobre el mapa.
  - `border-subtle` (`rgba(148, 163, 184, 0.16)`): bordes finos y consistentes.
- **Texto:**
  - Principal: `#f1f5f9` (`slate-100`).
  - Secundario: `#cbd5e1` (`slate-300`).
  - Atenuado (con contraste ≥ 4.5:1): `#94a3b8` (`slate-400`, evitar `slate-500` sobre oscuro para texto pequeño).
- **Acentos por sección (sólidos, sin gradientes en botones):**
  - **Geografía / Atlas:** azul oceánico (`#0284c7` / `sky-600`, hover `sky-500`).
  - **Historia / Documental:** ámbar pergamino (`#d97706` / `amber-600`, hover `amber-500`).
  - **Estados del reto:** acierto 1º (`#16a34a`), 2º (`#eab308`), 3º (`#ea580c`), fallo/peligro (`#dc2626`).

## 4. Radios, bordes y elevación

- **Controles e inputs:** `rounded-lg` (`8px`).
- **Tarjetas y modales:** `rounded-xl` (`12px`) o `rounded-2xl` (`16px`) de forma consistente.
- **Chips y badges pequeños:** `rounded-full`.
- **Elevación:** usar bordes nítidos (`border-white/10`) y sombras discretas. **Prohibido** el brillo neón (`shadow-glow`), los barridos de brillo (`home-shine`) y el `backdrop-blur` en elementos que no flotan sobre el mapa.

## 5. Iconografía y banderas

- **Iconos:** exclusivamente `lucide-react` con trazo consistente. Prohibido mezclar emojis (`🏝️`, `⚔️`, `⭐`, `🌍`, `✓`) como iconos de UI. Prohibido usar `Sparkles` como icono genérico.
- **Banderas:** siempre **SVG** (mediante el componente `FlagIcon` basado en `flag-icons`), nunca emojis regionales que fallan en navegadores de Windows.

## 6. Accesibilidad e interacción

- **Foco visible:** todo botón, enlace, tarjeta interactiva e input debe conservar un anillo `focus-visible` nítido. Nunca eliminar el foco sin sustituto.
- **Modales y hojas:** deben usar `role="dialog"`, `aria-modal="true"`, etiqueta accesible (`aria-label` o `aria-labelledby`), cierre con tecla `Escape` y botones de cierre con `aria-label`.
- **Zoom del navegador:** nunca bloquear el zoom en el viewport (`user-scalable=no` está prohibido).
- **Estados:** siempre mostrar estado de carga real (nunca pantalla en blanco ni mensaje de "vacío" mientras se descargan datos) y pedir confirmación antes de acciones destructivas.
- **Movimiento:** respetar siempre `prefers-reduced-motion: reduce`.
