import json
import tempfile
import unittest
from pathlib import Path

from nattyscope.ui import benjamim_local as bl


class Proc:
    def __init__(self, vivo=True):
        self.vivo, self.parado = vivo, False
    def poll(self):
        return None if self.vivo and not self.parado else 1
    def terminate(self):
        self.parado = True


def _achar(*existem):
    return lambda nome: f"/usr/bin/{nome}" if nome in existem else None


class TestAgentes(unittest.TestCase):
    def test_so_lista_agente_instalado_e_npx_quando_precisa(self):
        ids = lambda *e: [a["id"] for a in bl.agentes_instalados(_achar(*e))]
        self.assertEqual(ids("claude", "npx", "opencode"), ["claude", "opencode"])
        self.assertEqual(ids("claude"), [])   # claude roda por npx, que falta
        self.assertEqual(ids(), [])

    def test_config_so_enxerga_a_pasta_das_transcricoes(self):
        cfg = bl.configuracao("/tmp/x", [])
        self.assertEqual(cfg["server"]["allowedRoots"], [str(Path("/tmp/x").resolve())])
        self.assertEqual(cfg["server"]["host"], "127.0.0.1")


class TestLigar(unittest.TestCase):
    def _bj(self, achar, script_existe=True, livre=None, proc=None):
        d = Path(tempfile.mkdtemp())
        script = d / "benjamim.mjs"
        if script_existe:
            script.write_text("//", encoding="utf-8")
        chamadas = []
        def popen(argv, **kw):
            chamadas.append((argv, kw))
            return proc or Proc()
        estados = iter(livre) if livre else None
        b = bl.Benjamim(d / "raiz", casa=d / "casa", popen=popen, achar=achar, script=script,
                        livre=(lambda: next(estados)) if estados else (lambda: True), esperar_s=1)
        return b, chamadas, d

    def test_sem_node_sem_script_ou_sem_agente_explica_o_que_falta(self):
        b, _, _ = self._bj(_achar("claude", "npx"))
        self.assertIn("Node.js", b.ligar()["erro"])
        b, _, _ = self._bj(_achar("node", "claude", "npx"), script_existe=False)
        self.assertIn("embutir-benjamim", b.ligar()["erro"])
        b, _, _ = self._bj(_achar("node"))
        self.assertIn("nenhum agente", b.ligar()["erro"])

    def test_liga_com_token_novo_e_so_em_localhost(self):
        # livre(): True antes de ligar (porta livre), depois False (porta abriu)
        b, chamadas, d = self._bj(_achar("node", "claude", "npx"), livre=[True, False])
        r = b.ligar()
        self.assertTrue(r["ligado"])
        self.assertEqual(r["url"], "http://127.0.0.1:7788")
        self.assertEqual(len(r["token"]), 48)
        argv, kw = chamadas[0]
        self.assertEqual(argv[2:4], ["dev", "--config"])
        self.assertEqual(kw["env"]["BENJAMIM_TOKEN"], r["token"])
        cfg = json.loads((d / "casa" / "benjamim.json").read_text(encoding="utf-8"))
        self.assertEqual([a["id"] for a in cfg["agents"]], ["claude"])
        self.assertEqual(b.ligar()["token"], r["token"])   # chamar de novo não sobe outro

    def test_fecha_se_o_processo_morre_ao_abrir(self):
        b, _, _ = self._bj(_achar("node", "claude", "npx"), livre=[True, True, True], proc=Proc(vivo=False))
        r = b.ligar()
        self.assertFalse(r["ligado"]); self.assertIn("fechou logo", r["erro"])

    def test_desligar_encerra_o_processo(self):
        proc = Proc()
        b, _, _ = self._bj(_achar("node", "claude", "npx"), livre=[True, False], proc=proc)
        b.ligar(); b.desligar()
        self.assertTrue(proc.parado); self.assertFalse(b.estado()["ligado"])


if __name__ == "__main__":
    unittest.main()
