import tempfile
import unittest
from pathlib import Path

from nattyscope import compat


class TestCompat(unittest.TestCase):
    def test_variavel_nova_vence_a_antiga(self):
        amb = {"NATTYSCOPE_CACHE": "/novo", "VATTY_CACHE": "/antigo"}
        self.assertEqual(compat.env("CACHE", amb), "/novo")

    def test_variavel_antiga_ainda_vale_e_vazio_vira_none(self):
        self.assertEqual(compat.env("CACHE", {"VATTY_CACHE": "/antigo"}), "/antigo")
        self.assertIsNone(compat.env("CACHE", {}))

    def test_pasta_de_dados_antiga_continua_ate_mover(self):
        with tempfile.TemporaryDirectory() as d:
            home = Path(d)
            self.assertEqual(compat.casa(home), home / ".nattyscope")  # nada existe: a nova
            (home / ".vatty").mkdir()
            self.assertEqual(compat.casa(home), home / ".vatty")        # só a antiga existe
            (home / ".nattyscope").mkdir()
            self.assertEqual(compat.casa(home), home / ".nattyscope")   # a nova existe: ela vence

    def test_cache_segue_a_mesma_regra(self):
        with tempfile.TemporaryDirectory() as d:
            home = Path(d)
            (home / ".cache" / "vatty").mkdir(parents=True)
            self.assertEqual(compat.cache(home), home / ".cache" / "vatty")


if __name__ == "__main__":
    unittest.main()
