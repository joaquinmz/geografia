---
name: delegate-claude-code
description: Delega tareas de implementación, refactorización o revisión de código al CLI local oficial de Claude Code (`claude -p`) usando la suscripción Anthropic del usuario para ahorrar cuota de Antigravity.
---

# Delegar tareas a Claude Code CLI

Usa esta skill cuando el usuario pida delegar trabajo a Claude Code o cuando convenga descargar una tarea autocontenida (refactor, generación de tests, revisión profunda, análisis de múltiples archivos) usando su suscripción de Anthropic.

## Reglas previas obligatorias
1. Comprueba que `claude auth status` indique `"loggedIn": true` y que `ANTHROPIC_API_KEY` NO esté definida en la sesión (para usar la suscripción OAuth y no pago por API).
2. NUNCA pases `--bare` (desactiva OAuth) ni `--dangerously-skip-permissions` salvo petición explícita del usuario.
3. En Windows PowerShell, pasa el prompt vía `stdin` con comillas simples (`'...' | claude -p ...`) o here-string literal (`@' ... '@ | claude -p ...`) para evitar problemas de escapado con `$` o comillas.
4. Usa siempre `--permission-prompts none` para que el proceso nunca se quede colgado esperando confirmación interactiva.
5. Si es necesario ejecutar `claude` fuera del sandbox para que acceda a la red de Anthropic, ejecuta solo el comando de `claude` fuera del sandbox.

## Modos de ejecución
- **Solo lectura / análisis / revisión:**
  `--permission-mode dontAsk --permission-prompts none --allowedTools "Read,Grep,Glob"`
- **Edición de código en el workspace actual:**
  `--permission-mode acceptEdits --permission-prompts none --allowedTools "Read,Edit,Write,Grep,Glob,Bash(npm.cmd run build*),Bash(npm.cmd run history:test*)"`
- **Trabajo paralelo sin colisiones:**
  Añade `-w <nombre-tarea>` para aislar los cambios de Claude en un `git worktree`.

## Flujo de trabajo
1. Redacta un brief claro y autosuficiente (archivos objetivo, requisitos, criterios de aceptación y petición de resumen breve de archivos tocados y pruebas ejecutadas).
2. Ejecuta `claude -p --model sonnet --output-format json --no-session-persistence` (o `text` si no necesitas parsear JSON).
3. Revisa el `git diff` y valida con `npm.cmd run build` antes de cerrar la tarea.
