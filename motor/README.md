# motor — el motor de los Bichos

Paquete Python que orquesta a los bichos (agentes) sobre el **Claude Agent SDK** y habla con la app de
escritorio (Electron) por archivos JSON en `%APPDATA%\bichos`, sin red. Se invoca con el shim
`~/.local/bin/bichos` → `python -m motor` (venv en `~/.local/share/bichos/venv`).

## Flujo de una tarea (`tarea.ejecutar`)

```
pedido ─► portero (haiku, JSON) ─┬─ rapida  ─► responde Zapi al momento ─────────────┐
                                 ├─ directa ─► un solo bicho (Zapi, Glup, Bit…)       │
                                 └─ equipo  ─► Capi (modo plan) ─► ¿apruebas el plan? │
                                                 │                                    │
              punto de control "antes" (git) ◄───┘                                    │
              corrida: SDK + subagentes, hooks, aprobaciones                          │
              Champi verifica (nota 1-5) ─► si reprueba, corrección en la misma sesión│
              punto de control "despues" ─► resumen.md + historial ─► aviso en la app ┘
              memoria: nota de la tarea + lecciones + preferencias del humano
```

1. **Portero**: una llamada barata con salida estructurada elige `rapida | directa | equipo`, el bicho,
   el esfuerzo, un título y viñetas. Con `--pantalla` o `seguir` no se consulta.
2. **Plan**: en la ruta equipo, Capi arranca en `permission_mode="plan"`; su `ExitPlanMode` llega a la app
   como tarjeta «¿Apruebas este plan?» (15 min). Si se aprueba (o nadie responde) pasa a `acceptEdits`.
3. **Corrida**: `ClaudeSDKClient` con las opciones de `opciones.construir`. `Corrida` traduce cada mensaje
   del SDK en animaciones (encargos, pases, entregas) y en el registro `historial/<ts>.json`.
4. **Verificación**: si hubo archivos o fue ruta equipo, Champi (sonnet, solo lectura) califica la entrega;
   si reprueba, los problemas vuelven al líder como un turno más.
5. **Puntos de control**: foto git antes/después en `refs/bichos/<ts>/…` de la app y del workspace, sin tocar
   índice ni historial del humano. `bichos deshacer <ts>` revierte solo lo que tocó esa tarea.
6. **Memoria y aprendizaje**: se registra la tarea como nota y una llamada barata extrae 0-2 lecciones y
   0-3 preferencias del humano, que se inyectan en los prompts de las tareas siguientes.

## Módulos

| Módulo | Rol |
|---|---|
| `cli.py` / `__main__.py` | Punto de entrada `bichos …`; despacha los comandos y los hooks de Claude Code. |
| `tarea.py` | Orquesta una tarea de punta a punta (el flujo de arriba). |
| `portero.py` | Elige la ruta más barata que resuelve bien y titula el pedido. |
| `equipo.py` | Carga los bichos de `agents.json`, el prompt de Capi (`capi.md`) y las preferencias. |
| `opciones.py` | Arma `ClaudeAgentOptions`: herramientas permitidas por modo de pantalla, MCP, presupuesto, sandbox. |
| `corrida.py` | Estado de la tarea en curso: mensajes del SDK → animaciones + registro. |
| `permisos.py` | `can_use_tool`: aprobaciones vía la app y aprobación del plan. |
| `ganchos.py` | Hooks del SDK: bloqueos, traza, auditoría y aviso de inyección. |
| `seguridad.py` | Reglas: comandos/rutas bloqueados y detector de instrucciones inyectadas. |
| `calidad.py` | Verificación de Champi y el mensaje de corrección. |
| `puntos.py` | Puntos de control git y `deshacer`. |
| `seguir.py` | Retoma la sesión de una tarea anterior (`bichos seguir`). |
| `herramientas.py` | Servidor MCP en proceso `bichos`: memoria, preguntar, abrir y control de PC. |
| `consulta.py` | Llamadas cortas con JSON garantizado (portero, Champi, aprendizaje, juez). |
| `proveedor.py` | Proveedor de IA elegido y entorno de cada sesión. |
| `app.py` | Puente con la app: inbox/answers, config, historial. |
| `agenda.py` | Tareas programadas; la app llama `bichos agenda tick` cada minuto. |
| `vista.py` | Presencia en pantalla: esconder, ocultar bichos, aparición, acomodo. |
| `voz.py` | Voz a texto local con faster-whisper. |
| `traza.py` | Spans de modelo/herramienta/subagente con tiempos y tokens. |
| `etiquetas.py`, `comandos.py` | Textos en español de lo que hace cada herramienta o comando. |
| `nombres.py`, `texto.py` | Nombres de los bichos y utilidades de texto. |
| `memoria/notas.py` | Notas Markdown con frontmatter, búsqueda por palabras, filtro de secretos. |
| `memoria/semantica.py` | Embeddings locales (fastembed, multilingüe) con índice incremental. |
| `memoria/busqueda.py` | Búsqueda híbrida palabras + significado (`bichos memoria`). |
| `memoria/aprendizaje.py` | Lecciones y preferencias al cerrar cada tarea. |
| `memoria/preferencias.py` | `preferencias.md` (máx. 40, sin secretos). |
| `evals/correr.py`, `evals/juez.py`, `evals/casos.json` | Evals del portero y de tareas completas con juez. |

## Dónde viven los datos (`paths.py`)

| Constante | Ruta | Contenido |
|---|---|---|
| `APP` | `/mnt/c/Users/fabio.romero/bichos` | App Electron (y este paquete). |
| `APPDATA` | `…/AppData/Roaming/bichos` | `config.json`, `agenda.json`, `activo.txt`, `voz/`, `shot.png`. |
| `INBOX` / `ANSWERS` / `HIST` | `APPDATA/inbox`, `answers`, `historial` | Eventos a la app, respuestas, registro por tarea. |
| `WS` | `~/bichos-workspace` | cwd de los agentes (repo git propio para los puntos de control). |
| `CFG` | `WS/.bichos` | `agents.json`, `capi.md`, `indice-semantico.json`, `evals/`. |
| `LOGS` | `CFG/logs` | `auditoria.jsonl`, `<ts>.traza.jsonl`. |
| `RESULTADOS` | `WS/resultados/<ts>/` | Entregables y `resumen.md` de cada tarea. |
| `MEMORIA` | `WS/memoria` | Notas (proyectos, decisiones, runbooks, lecciones, tareas), `preferencias.md`. |
| `CONF` | `~/.config/bichos` | `proveedor.json`, `integraciones.json` (llaves; chmod 600). |
| `CLAUDE`, `NODE_WIN` | `~/.local/bin/claude`, `APP/runtime/node/node.exe` | Binarios auxiliares. |

## Comandos

```
bichos start | toggle | show | hide | quit | resultados | diag [panel]
bichos tarea [--pantalla] "pedido"      bichos seguir <ts> "pedido"     bichos deshacer <ts>
bichos memoria "consulta"               bichos agenda [lista | "diario 08:00" "pedido" | quitar <id> | tick]
bichos evals [ruta | completo] [--n N]  bichos proveedor [probar]
bichos modo [apagado|solo-ver|aprobacion|total]   bichos aprobacion [auto|manual]   bichos presupuesto [usd]
bichos esconder | aparecer | ocultar <bicho> | mostrar <bicho> | visibles | aparicion | acomodo
bichos avisa "texto" [--quien X] [--estado E] [--toast]
```

## Evals

- `bichos evals` (o `ruta`): pasa todos los casos de `evals/casos.json` por el portero en paralelo y compara
  ruta/bicho con lo esperado. Barato.
- `bichos evals completo [--n N]`: corre como tareas reales los casos con `criterios` y un juez (sonnet)
  pone una nota 1-5 por criterio. Caro: usar `--n`.
- Resultados en `~/bichos-workspace/.bichos/evals/<fecha>-<modo>.json`. Para un caso nuevo se agrega
  `{id, texto, ruta: [...], bicho?: [...], criterios?: [...]}` a `casos.json`.

## Seguridad

- **Bloqueos** (`seguridad.BLOQUEOS`, hook `PreToolUse`): `electron.exe`, cualquier acceso a
  `~/.config/bichos` / `proveedor*.json` / `integraciones*.json`, y `rm -rf` sobre `/`, `~`, `$HOME` o `*`.
- **Inyección**: tras `WebFetch`, `WebSearch` o un MCP externo, si la respuesta parece contener instrucciones
  se avisa en la app y se agrega al contexto del modelo que lo trate solo como datos.
- **Auditoría**: cada uso de herramienta (ok, bloqueado, error, posible inyección) queda en
  `CFG/logs/auditoria.jsonl`.
- **Aprobaciones**: `can_use_tool` pregunta a la app (automático con freno o tarjeta al humano; 10 min).
  El control de PC depende de `modo` y solo se habilita con `--pantalla`.
- Además: sandbox bwrap si existe, tope `presupuesto_usd` por tarea, `strict_mcp_config`, hooks del usuario
  apagados con `BICHOS_RUN=1`, y la memoria rechaza/oculta secretos.

## Agnóstico de proveedor

El motor nunca llama a una API directamente: todo pasa por el Claude Agent SDK con alias de modelo
(`opus`, `sonnet`, `haiku`). `proveedor.py` lee `~/.config/bichos/proveedor.json` y solo deja pasar una
lista blanca de variables (`ANTHROPIC_API_KEY`/`AUTH_TOKEN`/`BASE_URL`, `ANTHROPIC_DEFAULT_*_MODEL`,
Vertex, Bedrock). Sin ese archivo se usa la cuenta de Claude del usuario. Cambiar de proveedor
(API directa, Vertex, Bedrock o un gateway compatible) es editar ese JSON; `bichos proveedor probar` lo verifica.
