<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Hermes multi-repo workflow

- No trabajar directamente en `main` o `master`; usar una rama y un worktree por issue.
- No leer, imprimir, modificar ni commitear secretos.
- Mantener cada cambio limitado al alcance de su issue.
- Usar Conventional Commits.
- No hacer merge, publicar releases ni desplegar sin aprobación humana explícita.
- No declarar éxito sin ejecutar las verificaciones reales.

## Comandos del proyecto

- Instalar: `npm ci`
- Tests: no hay script de tests configurado actualmente.
- Linter: `npm run lint`
- Build: `npm run build`
- Desarrollo: `npm run dev`

## Informe obligatorio antes del PR

Reportar archivos modificados, comandos ejecutados y resultados, criterios de aceptación cumplidos, comprobaciones omitidas, riesgos y próximo paso.
