import os
from pathlib import Path

HOME = Path.home()
WIN_HOME = Path(os.environ.get("BICHOS_WIN_HOME", "/mnt/c/Users/fabio.romero"))
APP = WIN_HOME / "bichos"
APPDATA = WIN_HOME / "AppData/Roaming/bichos"
INBOX, ANSWERS, HIST = APPDATA / "inbox", APPDATA / "answers", APPDATA / "historial"
WS = HOME / "bichos-workspace"
CFG = WS / ".bichos"
LOGS, RESULTADOS, MEMORIA = CFG / "logs", WS / "resultados", WS / "memoria"
CONF = HOME / ".config/bichos"
CLAUDE = HOME / ".local/bin/claude"
NODE_WIN = APP / "runtime/node/node.exe"
