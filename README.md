# bichos

Agentes de escritorio: ocho personajes que viven sobre la barra de tareas de Windows y resuelven tareas como un equipo.

- `src/` — app Electron: `main/` (proceso principal), `overlay/` (los bichos en el escritorio), `results/` (ventana de resultados).
- `motor/` — orquestador en Python sobre el Claude Agent SDK. Arquitectura en [motor/README.md](motor/README.md).

Arranque: `start.vbs` (Windows) o `bichos start` (WSL).
