import json
import tempfile
import unittest
from pathlib import Path

from nattyscope.ui import benjamim, pedidos


def _raiz():
    d = Path(tempfile.mkdtemp())
    (d / "aula").mkdir()
    (d / "aula" / "fonte.json").write_text("{}", encoding="utf-8")
    (d / "aula" / "transcricao.json").write_text("{}", encoding="utf-8")
    (d / "aula" / "transcricao.txt").write_text("[00:01] oi", encoding="utf-8")
    return d


class TestBriefing(unittest.TestCase):
    def test_monta_prompt_com_pasta_saida_e_regras(self):
        raiz = _raiz()
        b = benjamim.briefing(raiz, "aula", "escrivao", "só as definições", hoje=lambda f: "2026-12-03")
        self.assertEqual(b["saida"], "pontos-chave-so-as-definicoes.md")
        self.assertIn(str((raiz / "aula").resolve()), b["prompt"])
        self.assertIn("Não use terminal nem rede", b["prompt"])
        self.assertNotIn("name: escrivao", b["prompt"])  # cabeçalho do agente fica de fora
        self.assertEqual(b["leitura_extra"], [str(benjamim.AGENTES_DIR)])

    def test_sem_objetivo_usa_geral(self):
        self.assertEqual(benjamim.briefing(_raiz(), "aula", "secretario")["saida"], "ata-geral.md")

    def test_tradutor_e_agente_desconhecido_sao_recusados(self):
        for ag in ("tradutor", "inventado"):
            with self.assertRaises(ValueError):
                benjamim.briefing(_raiz(), "aula", ag)


class TestConcluir(unittest.TestCase):
    def test_marca_pendentes_do_agente_como_feitos(self):
        raiz = _raiz()
        pedidos.registrar(raiz / "aula", ["escrivao", "cartas"], "x")
        self.assertEqual(benjamim.concluir(raiz, "aula", "escrivao", "../pontos-chave-x.md"), 1)
        lista = json.loads((raiz / "aula" / "pedidos.json").read_text(encoding="utf-8"))
        self.assertEqual([(p["agente"], p["estado"]) for p in lista], [("escrivao", "feito"), ("cartas", "pendente")])
        self.assertEqual(lista[0]["arquivo"], "pontos-chave-x.md")  # só o nome, sem caminho

    def test_sem_pedido_anotado_deixa_o_rastro_como_feito(self):
        raiz = _raiz()
        self.assertEqual(benjamim.concluir(raiz, "aula", "escrivao", "a.md"), 1)
        lista = json.loads((raiz / "aula" / "pedidos.json").read_text(encoding="utf-8"))
        self.assertEqual((lista[0]["estado"], lista[0]["arquivo"]), ("feito", "a.md"))


if __name__ == "__main__":
    unittest.main()
