"""
Liga o Benjamim (gateway de agentes) neste PC, para a interface falar com Claude Code, Codex e OpenCode.

O servidor do Benjamim vem num arquivo só (`recursos/benjamim.mjs`, gerado por `node scripts/embutir-benjamim.mjs`)
e roda com o Node do sistema, só em 127.0.0.1, com um token novo a cada vez. Ele só enxerga a pasta das
transcrições (`allowedRoots`); a Natty ainda recusa terminal e rede por cima disso (`permissao.ts`).
Config e log ficam em `~/.nattyscope/benjamim*`.
"""

import json
import os
import secrets
import shutil
import socket
import subprocess
import time
from pathlib import Path

from .. import compat

PORTA = 7788
SCRIPT = Path(__file__).resolve().parent / "recursos" / "benjamim.mjs"

# id -> (rótulo, programa que precisa existir, comando, argumentos)
AGENTES = {
    "claude": ("Claude Code", "claude", "npx", ["-y", "@agentclientprotocol/claude-agent-acp@0.113.0"]),
    "codex": ("Codex", "codex", "npx", ["-y", "@agentclientprotocol/codex-acp@2.12.1"]),
    "opencode": ("OpenCode", "opencode", "opencode", ["acp"]),
}


def agentes_instalados(achar=shutil.which) -> list:
    """Os agentes que dá para usar: o programa existe e, quando roda por npx, o npx também."""
    lista = []
    for id_, (rotulo, programa, comando, args) in AGENTES.items():
        if achar(programa) and achar(comando):
            lista.append({"id": id_, "label": rotulo, "kind": "acp", "command": comando, "args": args})
    return lista


def configuracao(raiz, agentes: list, porta: int = PORTA) -> dict:
    return {"server": {"host": "127.0.0.1", "port": porta, "allowedRoots": [str(Path(raiz).resolve())],
                       "allowedOrigins": ["http://localhost:*", "http://127.0.0.1:*"]},
            "agents": agentes}


def porta_livre(porta: int = PORTA) -> bool:
    with socket.socket() as s:
        s.settimeout(0.3)
        return s.connect_ex(("127.0.0.1", porta)) != 0


class Benjamim:
    """Um Benjamim local por painel: liga uma vez e devolve o endereço e o token."""

    def __init__(self, raiz, casa=None, popen=subprocess.Popen, achar=shutil.which, script=SCRIPT, livre=porta_livre,
                 esperar_s: float = 10.0):
        self.raiz, self.popen, self.achar, self.script, self.livre = Path(raiz), popen, achar, Path(script), livre
        self.casa = Path(casa) if casa else compat.casa()
        self.esperar_s = esperar_s
        self.proc = None
        self.token = ""

    def estado(self, erro: str = "") -> dict:
        ligado = self.proc is not None and self.proc.poll() is None
        return {"ligado": ligado, "url": f"http://127.0.0.1:{PORTA}" if ligado else "", "token": self.token if ligado else "",
                "agentes": [{"id": a["id"], "label": a["label"]} for a in agentes_instalados(self.achar)],
                "erro": erro}

    def ligar(self) -> dict:
        if self.proc is not None and self.proc.poll() is None:
            return self.estado()
        node = self.achar("node")
        if not node:
            return self.estado("Preciso do Node.js 22 ou mais novo (nodejs.org) para ligar o Benjamim.")
        if not self.script.is_file():
            return self.estado("O Benjamim não está embutido. Rode: node scripts/embutir-benjamim.mjs")
        agentes = agentes_instalados(self.achar)
        if not agentes:
            return self.estado("Não achei nenhum agente instalado (Claude Code, Codex ou OpenCode).")
        if not self.livre():
            return self.estado(f"A porta {PORTA} está ocupada por outro programa.")
        self.casa.mkdir(parents=True, exist_ok=True)
        cfg = self.casa / "benjamim.json"
        cfg.write_text(json.dumps(configuracao(self.raiz, agentes), indent=2), encoding="utf-8")
        self.token = secrets.token_hex(24)
        ambiente = {**os.environ, "BENJAMIM_TOKEN": self.token, "BENJAMIM_HOME": str(self.casa / "benjamim")}
        with open(self.casa / "benjamim.log", "wb") as log:   # o processo herda o arquivo; aqui já pode fechar
            self.proc = self.popen([node, str(self.script), "dev", "--config", str(cfg), "--port", str(PORTA)],
                                   env=ambiente, stdin=subprocess.DEVNULL, stdout=log, stderr=log)
        limite = time.monotonic() + self.esperar_s
        while time.monotonic() < limite:
            if self.proc.poll() is not None:
                return self.estado("O Benjamim fechou logo depois de abrir. Detalhes em ~/.nattyscope/benjamim.log")
            if not self.livre():   # a porta abriu
                return self.estado()
            time.sleep(0.2)
        self.desligar()
        return self.estado("O Benjamim não iniciou. Detalhes em ~/.nattyscope/benjamim.log")

    def desligar(self):
        if self.proc is not None and self.proc.poll() is None:
            self.proc.terminate()
        self.proc = None
