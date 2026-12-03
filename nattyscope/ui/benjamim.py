"""
Apoio ao Benjamim (o gateway de agentes que o painel novo usa, no navegador).

Quem fala com o Benjamim é a interface (WebSocket). Aqui o servidor só entrega o que ela precisa para
mandar um agente trabalhar **dentro da pasta do vídeo**: o texto do agente (`.claude/agents/<id>.md`),
o briefing pronto e as pastas permitidas; e, no fim, marca o pedido como feito.

O agente só pode ler e escrever arquivo na pasta do vídeo (e ler `.claude/agents/`). Terminal e rede são
recusados pela interface. Por isso o Tradutor, que precisa rodar `nattyscope traduzir`, não passa por aqui.
"""

import re
import time
import unicodedata
from pathlib import Path

from . import biblioteca, pedidos

PROJETO = Path(__file__).resolve().parent.parent.parent
AGENTES_DIR = PROJETO / ".claude" / "agents"

# agente -> prefixo do arquivo de saída
SAIDA = {"escrivao": "pontos-chave", "preceptor": "didatico", "secretario": "ata", "cartas": "cartoes",
         "perito": "pericia", "apresentador": "apresentacao"}
EXTENSAO = {"escrivao": ".md", "preceptor": ".md", "secretario": ".md", "cartas": ".md", "perito": ".md",
            "apresentador": ".md"}


def _slug(texto: str) -> str:
    sem = unicodedata.normalize("NFD", str(texto or "").lower())
    texto = re.sub(r"[^a-z0-9]+", "-", "".join(c for c in sem if not unicodedata.combining(c))).strip("-")
    return texto[:40] or "geral"


def _corpo(arquivo: Path) -> str:
    """O texto do agente sem o cabeçalho (--- ... ---)."""
    texto = arquivo.read_text(encoding="utf-8")
    if texto.startswith("---"):
        fim = texto.find("\n---", 3)
        if fim != -1:
            return texto[fim + 4:].lstrip("\n")
    return texto


def briefing(raiz, slug: str, agente: str, objetivo: str = "", hoje=time.strftime) -> dict:
    """Tudo que a interface precisa para mandar `agente` trabalhar no vídeo `slug`."""
    if agente not in SAIDA:
        raise ValueError("Esse agente não passa pelo Benjamim (o Tradutor precisa do terminal): use o Claude Code.")
    pasta = biblioteca.pasta_de(raiz, slug).resolve()
    arquivo = AGENTES_DIR / f"{agente}.md"
    if not arquivo.is_file():
        raise ValueError(f"Não achei o agente {agente} em .claude/agents/.")
    nome = pedidos.AGENTES[agente][0]
    objetivo = " ".join(str(objetivo or "").split())[:pedidos.OBJETIVO_MAX]
    saida = f"{SAIDA[agente]}-{_slug(objetivo)}{EXTENSAO[agente]}"
    data = hoje("%Y-%m-%d")
    prompt = (
        f"{_corpo(arquivo)}\n\n---\n\n## Briefing desta vez\n\n"
        f"- **pasta**: {pasta}\n- **foco/objetivo**: {objetivo or 'tudo'}\n- **extensão**: medio\n"
        f"- **arquivo de saída**: {pasta / saida}\n- **data**: {data}\n\n"
        "Regras desta execução: leia e escreva arquivos só dentro da pasta acima. Não use terminal nem rede. "
        "Quando terminar, responda com uma linha: o nome do arquivo que você escreveu."
    )
    return {"agente": agente, "nome": nome, "pasta": str(pasta), "saida": saida, "prompt": prompt,
            "leitura_extra": [str(AGENTES_DIR)]}


def concluir(raiz, slug: str, agente: str, arquivo: str) -> int:
    """Marca como feitos os pedidos pendentes desse agente na pasta. Devolve quantos."""
    pasta = biblioteca.pasta_de(raiz, slug)
    nome = Path(str(arquivo or "")).name
    n = pedidos.marcar_feito(pasta, agente, nome)
    if not n and pedidos.registrar(pasta, [agente]):   # ninguém tinha anotado: deixa o rastro mesmo assim
        n = pedidos.marcar_feito(pasta, agente, nome)
    return n
