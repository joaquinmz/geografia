---
trigger: always_on
---

# División de trabajo automática: Antigravity + Claude Code

El usuario dispone de suscripción propia en **Claude Code** (`claude.exe` local) y desea optimizar sus cuotas delegando proactivamente la programación pesada a Claude Code sin esperar a que lo pida.

## Quién hace qué (decisión autónoma)

### Delegar a Claude Code (`claude -p`, ver skill `delegate-claude-code`)
Usa Claude Code cuando la tarea implique **implementación compleja o cambios de código extensos**:
- Refactorizaciones grandes (dividir monolitos como `App.tsx`, `GlobeView.tsx`, `LessonPlayer.tsx`, `Mascot.tsx`).
- Construir funcionalidades nuevas completas o migrar múltiples componentes (por ejemplo, crear librería de primitivas UI o migrar todo i18n a diccionarios).
- Cambios profundos de lógica de negocio, estado complejo, o pipelines en `scripts/history/`.
- Cuando conviene trabajar en paralelo en un `git worktree` (`-w <tarea>`).

### Hacer directamente desde Antigravity (coordinador)
Antigravity actúa como arquitecto, revisor y especialista multimedia:
- **Planificar y diseñar** la arquitectura, `DESIGN.md` y dividir tareas en briefs claros y verificables.
- **Revisar código** (`git diff`, auditoría de calidad/accesibilidad/anti-slop) tras los cambios de Claude Code.
- **Validar y compilar** (`npm.cmd run build`, `npm.cmd run history:test`) y corregir detalles pequeños/rápidos (ediciones puntuales de 1–2 archivos donde lanzar Claude sería más lento que editar directamente).
- **Crear y editar imágenes/assets visuales** (iconos de la app, imagen Open Graph 1200×630, ilustraciones, fondos) usando el subagente `image-generator`.
- **Investigar** documentación web, repositorios y decisiones de diseño.

## Reglas operativas al delegar a Claude Code
1. Ejecuta `claude` fuera del sandbox (`BypassSandbox: true`) solo para el comando de `claude`, ya que necesita leer las credenciales de Windows y conectar con la API de Anthropic.
2. Verifica que `ANTHROPIC_API_KEY` no esté definida y nunca pases `--bare` (para consumir la suscripción OAuth del usuario).
3. Pasa siempre el prompt por `stdin` en PowerShell (`@' ... '@ | claude -p ...`) con `--permission-mode acceptEdits --permission-prompts none --no-session-persistence` y `--allowedTools` acotadas.
4. Revisa siempre el `git diff` y valida el build antes de reportar al usuario.
