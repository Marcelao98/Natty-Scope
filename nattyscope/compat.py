"""
Compatibilidade com a época em que o programa se chamava Vatty.

Variáveis de ambiente `NATTYSCOPE_*` valem; se não existirem, a antiga `VATTY_*` ainda é lida.
Pastas de dados: `~/.nattyscope` e `~/.cache/nattyscope`; quem já tinha `~/.vatty` continua nela
até mover (nada é copiado nem apagado sozinho).
"""

import os
from pathlib import Path


def env(nome: str, ambiente=None) -> str | None:
    """Lê NATTYSCOPE_<nome>; se faltar, lê a antiga VATTY_<nome>."""
    ambiente = os.environ if ambiente is None else ambiente
    return ambiente.get(f"NATTYSCOPE_{nome}") or ambiente.get(f"VATTY_{nome}") or None


def casa(home: Path | None = None) -> Path:
    """Pasta de dados do usuário: ~/.nattyscope (ou ~/.vatty, se só ela existir)."""
    home = Path.home() if home is None else Path(home)
    nova, antiga = home / ".nattyscope", home / ".vatty"
    return antiga if antiga.exists() and not nova.exists() else nova


def cache(home: Path | None = None) -> Path:
    """Pasta de cache: ~/.cache/nattyscope (ou ~/.cache/vatty, se só ela existir)."""
    home = Path.home() if home is None else Path(home)
    nova, antiga = home / ".cache" / "nattyscope", home / ".cache" / "vatty"
    return antiga if antiga.exists() and not nova.exists() else nova
