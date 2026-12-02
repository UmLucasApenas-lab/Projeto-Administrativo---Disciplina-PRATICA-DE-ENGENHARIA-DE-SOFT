import unittest
import os
import tempfile
from unittest.mock import patch
from app import app
from utils.seed_nfs import seed_200_nfs


class TestRagEtapa3(unittest.TestCase):
    def setUp(self):
        self.temp_db_fd, self.temp_db_path = tempfile.mkstemp()
        self.db_patcher = patch("utils.database.DB_PATH", self.temp_db_path)
        self.db_patcher.start()

        import utils.database as db
        self.db = db
        self.db.init_db()
        seed_200_nfs(target_total=200, reset=True)

        self.client = app.test_client()

    def tearDown(self):
        self.db_patcher.stop()
        try:
            os.close(self.temp_db_fd)
            if os.path.exists(self.temp_db_path):
                os.remove(self.temp_db_path)
        except Exception:
            pass

    def test_seed_200_nfs_and_status(self):
        resp = self.client.get("/api/rag/status")
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertEqual(data["total_nfs"], 200)

        resp_idx = self.client.post("/api/rag/reindexar")
        self.assertEqual(resp_idx.status_code, 200)
        idx_data = resp_idx.get_json()
        self.assertTrue(idx_data["success"])
        self.assertEqual(idx_data["indexed"], 200)

        resp_status2 = self.client.get("/api/rag/status")
        self.assertEqual(resp_status2.get_json()["total_embeddings"], 200)

    def test_rag_simples_queries(self):
        resp_min = self.client.post("/api/rag/consultar", json={
            "pergunta": "As 3 menores notas fiscais",
            "modo": "simples"
        })
        self.assertEqual(resp_min.status_code, 200)
        d_min = resp_min.get_json()
        self.assertEqual(d_min["modo"], "simples")
        self.assertEqual(d_min["total_base"], 200)
        self.assertEqual(len(d_min["notas"]), 3)
        vals_min = [n["valor_total"] for n in d_min["notas"]]
        self.assertEqual(vals_min, sorted(vals_min))
        self.assertLess(vals_min[0], 500.0)

        resp_max = self.client.post("/api/rag/consultar", json={
            "pergunta": "As 5 maiores notas fiscais",
            "modo": "simples"
        })
        self.assertEqual(resp_max.status_code, 200)
        d_max = resp_max.get_json()
        self.assertEqual(len(d_max["notas"]), 5)
        vals_max = [n["valor_total"] for n in d_max["notas"]]
        self.assertEqual(vals_max, sorted(vals_max, reverse=True))
        self.assertGreater(vals_max[0], 150000.0)

        resp_soja = self.client.post("/api/rag/consultar", json={
            "pergunta": "Sementes de soja compradas em 2024",
            "modo": "simples"
        })
        self.assertEqual(resp_soja.status_code, 200)
        d_soja = resp_soja.get_json()
        self.assertGreater(d_soja["total_encontradas"], 0)
        for nf in d_soja["notas"]:
            self.assertTrue(nf["data_emissao"].startswith("2024"))

        resp_2025 = self.client.post("/api/rag/consultar", json={
            "pergunta": "Quantas notas foram emitidas em 2025",
            "modo": "simples"
        })
        self.assertEqual(resp_2025.status_code, 200)
        d_2025 = resp_2025.get_json()
        self.assertGreater(d_2025["total_encontradas"], 50)
        self.assertIn("2025", d_2025["resposta_llm"])

    def test_rag_semantico_embeddings(self):
        resp = self.client.post("/api/rag/consultar", json={
            "pergunta": "Tive alguma despesa com pagamento de funcionários ou contratação de pessoal?",
            "modo": "semantico"
        })
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertEqual(data["modo"], "semantico")
        self.assertEqual(data["modo_label"], "Semântico (Embeddings)")
        self.assertGreater(data["total_encontradas"], 0)
        self.assertGreater(len(data["notas"]), 0)
        self.assertGreater(data["notas"][0]["similaridade_pct"], 20.0)
        self.assertEqual(data["notas"][0]["categoria"], "RECURSOS HUMANOS")
        self.assertTrue(len(data["resposta_llm"]) > 40)

    def test_rag_semantico_out_of_domain_returns_zero_matches(self):
        for pergunta in [
            "Tive alguma cobrança ou tarifa vinda de bancos ou instituições financeiras?",
            "Comprei passagem aérea ou hospedagem em hotel?",
            "Tive gastos com restaurante ou alimentação?",
        ]:
            resp = self.client.post("/api/rag/consultar", json={
                "pergunta": pergunta,
                "modo": "semantico"
            })
            self.assertEqual(resp.status_code, 200)
            data = resp.get_json()
            self.assertEqual(data["total_encontradas"], 0, f"Falso positivo para: {pergunta}")
            self.assertEqual(len(data["notas"]), 0)
            self.assertIn("Nenhuma nota fiscal", data["resposta_llm"])

    def test_rag_comparar_and_auditoria(self):
        resp = self.client.post("/api/rag/comparar", json={
            "pergunta": "Notas de diesel e lubrificantes"
        })
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertIn("simples", data)
        self.assertIn("semantico", data)
        self.assertGreater(data["simples"]["total_encontradas"], 0)
        self.assertGreater(data["semantico"]["total_encontradas"], 0)
        self.assertIn("auditoria", data["semantico"])
        self.assertEqual(data["semantico"]["auditoria"]["limiar_similaridade_pct"], 25.0)
        self.assertGreater(data["semantico"]["auditoria"]["total_embeddings_base"], 0)

    def test_rag_empty_question_returns_400(self):
        resp = self.client.post("/api/rag/consultar", json={"pergunta": "   ", "modo": "simples"})
        self.assertEqual(resp.status_code, 400)


if __name__ == "__main__":
    unittest.main()
