"""
Agente Inteligente de Consulta com RAG (Etapa 3 - Projeto Administrativo-Financeiro UniRV).
Suporta dois modos de recuperação aumentada por geração:
  1. RAG SIMPLES: busca lexical / estruturada sobre o banco de dados + elaboração com LLM.
  2. RAG SEMÂNTICO (EMBEDDINGS): vetorização (Gemini Embeddings ou Embeddings Semânticos Locais)
     com cache persistido em SQLite + similaridade de cosseno + elaboração com LLM.
"""

import os
import re
import math
import time
import hashlib
import unicodedata
from dotenv import load_dotenv

from utils.database import (
    get_all_movimentos_for_rag,
    get_movimento_embeddings,
    save_movimento_embeddings_batch,
    clear_movimento_embeddings,
    get_rag_stats,
)

load_dotenv()

STOPWORDS_PT = {
    "a", "o", "as", "os", "um", "uma", "uns", "umas", "de", "do", "da", "dos", "das",
    "em", "no", "na", "nos", "nas", "por", "para", "com", "sem", "sob", "sobre",
    "e", "ou", "que", "qual", "quais", "como", "onde", "quando", "quem", "cujo",
    "me", "te", "se", "nos", "vos", "lhe", "lhes", "eu", "tu", "ele", "ela",
    "foi", "foram", "sao", "eh", "era", "eram", "ser", "estar", "ter", "tive", "teve",
    "tem", "têm", "tinha", "havia", "houve", "ha", "há", "algum", "alguma", "alguns",
    "algumas", "todo", "toda", "todos", "todas", "mais", "menos", "muito", "muita",
    "nota", "notas", "fiscal", "fiscais", "nf", "nfs", "dados", "registro",
    "registros", "valor", "valores", "despesa", "despesas", "gasto", "gastos", "gastei",
    "comprada", "compradas", "comprado", "comprados", "emitida", "emitidas", "emitido",
    "emitidos", "feita", "feitas", "feito", "feitos", "existe", "existem", "mostre",
    "mostrar", "liste", "listar", "buscar", "busque", "encontre", "encontrar", "quero",
    "saber", "ver", "sobre", "referente", "referentes", "ano", "mes", "dia",
}

SEMANTIC_CONCEPTS = [
    ("combustivel", ["diesel", "s10", "s500", "combustivel", "lubrificante", "oleo", "graxa", "abastecimento", "posto", "hidraulico"]),
    ("fertilizante", ["fertilizante", "adubo", "npk", "ureia", "potassio", "kcl", "calcario", "fosfatado", "map", "foliar", "adubacao", "micronutriente"]),
    ("semente", ["semente", "soja", "milho", "cultivar", "plantio", "safra", "safrinha", "hibrido", "transgenica", "inoculante", "saca"]),
    ("defensivo", ["defensivo", "herbicida", "glifosato", "fungicida", "inseticida", "praga", "lagarta", "ferrugem", "adjuvante", "pulverizacao"]),
    ("frete_logistica", ["frete", "transporte", "logistica", "rodoviario", "caminhao", "escoamento", "carga", "prancha", "deslocamento", "colheita", "mecanizada"]),
    ("seguro", ["seguro", "apolice", "protecao", "multirrisco", "granizo", "seca", "cobertura", "patrimonial", "sinistro", "seguradora"]),
    ("rh_pessoal", ["funcionario", "funcionarios", "pessoal", "contratacao", "folha", "pagamento", "salario", "salarios", "trabalhista", "encargo", "recrutamento", "mao", "obra", "operador", "diarista", "nr31", "epi", "aso", "recursos", "humanos", "rh"]),
    ("manutencao", ["manutencao", "peca", "pecas", "trator", "colheitadeira", "plantadeira", "pulverizador", "filtro", "rolamento", "correia", "pneu", "oficina", "revisao", "reparo", "bomba", "john", "deere", "case"]),
    ("infraestrutura", ["energia", "eletrica", "pivo", "irrigacao", "silo", "armazenagem", "secagem", "internet", "satelite", "galpao", "infraestrutura", "transformador", "utilidade"]),
    ("administrativo", ["contabilidade", "contabil", "honorario", "software", "sistema", "telemetria", "escritorio", "papelaria", "certificado", "digital", "consultoria", "ambiental", "administrativa"]),
    ("impostos", ["imposto", "taxa", "taxas", "itr", "funrural", "tributo", "licenciamento", "emolumento", "fiscal", "recolhimento"]),
    ("investimentos", ["investimento", "aquisicao", "drone", "solar", "fotovoltaica", "implemento", "grade", "subsolador", "equipamento"]),
    ("bancario_financeiro", ["banco", "bancos", "bancario", "bancaria", "tarifa", "tarifas", "cobranca", "juros", "iof", "boleto", "ted", "doc", "pix", "financiamento", "emprestimo", "instituicao", "instituicoes", "financeira", "financeiras", "cartao", "anuidade"]),
    ("viagem_alimentacao", ["passagem", "aerea", "voo", "hotel", "hospedagem", "diaria", "restaurante", "alimentacao", "refeicao", "almoco", "jantar", "viagem"]),
]

LOCAL_MODEL_NAME = "local-semantic-embeddings-v2"
HASH_DIM = 512
CONCEPT_DIM = len(SEMANTIC_CONCEPTS)


def _normalize(text: str) -> str:
    if not text:
        return ""
    nfkd = unicodedata.normalize("NFKD", str(text))
    ascii_str = "".join(c for c in nfkd if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9\s]", " ", ascii_str.lower()).strip()


def _stem_pt(word: str) -> str:
    """Stemming leve em português para plural e flexões comuns."""
    w = word.strip()
    if len(w) <= 4:
        return w
    for suffix in ("coes", "sao", "oes", "ais", "eis", "ois", "ns", "es", "is", "as", "os", "s"):
        if w.endswith(suffix) and len(w) - len(suffix) >= 4:
            return w[: -len(suffix)]
    return w


def _extract_year_from_date(date_str: str):
    if not date_str:
        return None
    m_iso = re.match(r"^(\d{4})-\d{2}-\d{2}", str(date_str).strip())
    if m_iso:
        return int(m_iso.group(1))
    m_br = re.search(r"(\d{4})$", str(date_str).strip())
    if m_br:
        return int(m_br.group(1))
    return None


def _format_brl(value: float) -> str:
    try:
        v = float(value or 0.0)
    except Exception:
        v = 0.0
    formatted = f"{v:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {formatted}"


def _build_nf_document_text(nf: dict) -> str:
    return (
        f"NF {nf.get('numero_documento') or nf.get('id')} | "
        f"Data: {nf.get('data_emissao') or 'N/A'} | "
        f"Valor: {_format_brl(nf.get('valor_total', 0))} | "
        f"Categoria: {nf.get('categoria') or 'NÃO CLASSIFICADO'} | "
        f"Fornecedor: {nf.get('fornecedor') or 'Não informado'} | "
        f"Faturado: {nf.get('faturado') or 'Não informado'} | "
        f"Descrição: {nf.get('descricao') or ''}"
    )


def _cosine_similarity(v1: list, v2: list) -> float:
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.0
    dot = 0.0
    n1 = 0.0
    n2 = 0.0
    for a, b in zip(v1, v2):
        dot += a * b
        n1 += a * a
        n2 += b * b
    if n1 <= 0.0 or n2 <= 0.0:
        return 0.0
    return max(0.0, min(1.0, dot / (math.sqrt(n1) * math.sqrt(n2))))


def _compute_local_embedding(text: str) -> list:
    """
    Gera um vetor denso normalizado (L2) combinando:
    - Dimensões de conceitos semânticos do domínio agro-financeiro (peso alto)
    - Dimensões de hash de tokens, stems e n-gramas de caracteres
    """
    norm = _normalize(text)
    tokens = [t for t in norm.split() if len(t) >= 2 and t not in STOPWORDS_PT]
    stems = [_stem_pt(t) for t in tokens]

    vec = [0.0] * (CONCEPT_DIM + HASH_DIM)

    token_set = set(tokens) | set(stems)
    for c_idx, (_, keywords) in enumerate(SEMANTIC_CONCEPTS):
        score = 0.0
        for kw in keywords:
            kw_stem = _stem_pt(kw)
            if kw in token_set or kw_stem in token_set:
                score += 1.0
            elif any(kw_stem in t or t in kw_stem for t in token_set if len(t) >= 4 and len(kw_stem) >= 4):
                score += 0.65
        if score > 0:
            vec[c_idx] = min(3.0, math.log1p(score) * 2.2)

    def _hash_add(feature: str, weight: float):
        h = int(hashlib.md5(feature.encode("utf-8")).hexdigest()[:8], 16)
        idx = CONCEPT_DIM + (h % HASH_DIM)
        sign = 1.0 if ((h >> 8) & 1) == 0 else -1.0
        vec[idx] += sign * weight

    for t in tokens:
        _hash_add(f"w:{t}", 1.2)
        st = _stem_pt(t)
        if st != t:
            _hash_add(f"s:{st}", 1.0)
        if len(t) >= 5:
            for i in range(len(t) - 2):
                _hash_add(f"g:{t[i:i+3]}", 0.08)

    norm_val = math.sqrt(sum(x * x for x in vec))
    if norm_val > 0:
        vec = [round(x / norm_val, 6) for x in vec]
    return vec


class AgentRAG:
    """Agente inteligente de consulta RAG (Simples e Semântico com Embeddings)."""

    def __init__(self, api_key=None):
        self.api_key = api_key or os.getenv("GEMINI_API_KEY")

    def _get_client(self, override_key=None):
        key = override_key or self.api_key or os.getenv("GEMINI_API_KEY")
        if not key or key.strip() in ("", "sua_chave_gemini_aqui"):
            return None, "Chave de API Gemini não configurada."
        try:
            from google import genai
            client = genai.Client(api_key=key.strip())
            return client, None
        except Exception as e:
            return None, str(e)

    def _parse_query_intent(self, pergunta: str) -> dict:
        norm = _normalize(pergunta)

        year_match = re.search(r"\b(202[0-9])\b", norm)
        year = int(year_match.group(1)) if year_match else None

        order = None
        limit = None
        if re.search(r"\b(maior|maiores|mais car[ao]s?|mais alt[ao]s?|top)\b", norm):
            order = "desc"
        elif re.search(r"\b(menor|menores|mais barat[ao]s?|mais baix[ao]s?)\b", norm):
            order = "asc"

        if order:
            num_match = re.search(r"\b(\d{1,2})\b", norm)
            if num_match:
                val = int(num_match.group(1))
                if 1 <= val <= 50 and val != year:
                    limit = val
            if not limit:
                limit = 5

        is_count = bool(re.search(r"\b(quantas|quantos|quantidade|numero de)\b", norm))
        is_total = bool(re.search(r"\b(total|quanto|soma|somatorio)\b", norm))

        cmd_words = {
            "maior", "maiores", "menor", "menores", "caro", "cara", "caros", "caras",
            "barato", "barata", "baratos", "baratas", "alto", "alta", "altos", "altas",
            "baixo", "baixa", "baixos", "baixas", "top", "quantas", "quantos", "quantidade",
            "total", "quanto", "soma", "somatorio",
        }
        raw_tokens = norm.split()
        keywords = []
        for t in raw_tokens:
            if len(t) < 2:
                continue
            if t in STOPWORDS_PT or t in cmd_words:
                continue
            if year and t == str(year):
                continue
            if limit and t == str(limit):
                continue
            keywords.append(t)

        return {
            "norm": norm,
            "year": year,
            "order": order,
            "limit": limit,
            "is_count": is_count,
            "is_total": is_total,
            "keywords": keywords,
        }

    def _embed_texts_with_gemini(self, client, texts: list):
        """Tenta gerar embeddings reais com a API Google Gemini."""
        models_to_try = ["text-embedding-004", "gemini-embedding-001"]
        for model_name in models_to_try:
            try:
                all_vectors = []
                batch_size = 50
                for start in range(0, len(texts), batch_size):
                    batch = texts[start : start + batch_size]
                    resp = client.models.embed_content(
                        model=model_name,
                        contents=batch,
                    )
                    if hasattr(resp, "embeddings") and resp.embeddings:
                        for emb in resp.embeddings:
                            all_vectors.append(list(emb.values))
                    else:
                        raise ValueError("Resposta de embeddings vazia.")
                if len(all_vectors) == len(texts):
                    return all_vectors, model_name
            except Exception:
                continue
        return None, None

    def reindexar_embeddings(self, custom_api_key=None, force: bool = True) -> dict:
        """Gera e persiste embeddings para todas as NFs ativas no banco."""
        nfs = get_all_movimentos_for_rag()
        if force:
            clear_movimento_embeddings()

        if not nfs:
            return {"indexed": 0, "modelo": LOCAL_MODEL_NAME}

        client, _ = self._get_client(override_key=custom_api_key)
        texts = [_build_nf_document_text(nf) for nf in nfs]

        vectors = None
        model_used = LOCAL_MODEL_NAME

        if client:
            vectors, gem_model = self._embed_texts_with_gemini(client, texts)
            if vectors and gem_model:
                model_used = gem_model

        if not vectors:
            vectors = [_compute_local_embedding(t) for t in texts]
            model_used = LOCAL_MODEL_NAME

        batch_items = [
            (nf["id"], texto, vetor, model_used)
            for nf, texto, vetor in zip(nfs, texts, vectors)
        ]
        save_movimento_embeddings_batch(batch_items)
        return {"indexed": len(batch_items), "modelo": model_used}

    def _ensure_embeddings_for_nfs(self, nfs: list, custom_api_key=None):
        """
        Garante que todas as NFs tenham embeddings em cache no SQLite.
        Usa Gemini Embeddings quando chave válida está disponível; caso contrário, usa embeddings locais.
        """
        client, _ = self._get_client(override_key=custom_api_key)
        target_model = None

        if client:
            existing_all = get_movimento_embeddings()
            gemini_models = {v["modelo"] for v in existing_all.values() if v["modelo"] != LOCAL_MODEL_NAME}
            if gemini_models:
                target_model = next(iter(gemini_models))
                cached = {k: v for k, v in existing_all.items() if v["modelo"] == target_model}
            else:
                cached = {}

            missing_nfs = [nf for nf in nfs if nf["id"] not in cached]
            if missing_nfs:
                texts = [_build_nf_document_text(nf) for nf in missing_nfs]
                vecs, gem_model = self._embed_texts_with_gemini(client, texts)
                if vecs and gem_model:
                    target_model = gem_model
                    items = [
                        (nf["id"], txt, vec, gem_model)
                        for nf, txt, vec in zip(missing_nfs, texts, vecs)
                    ]
                    save_movimento_embeddings_batch(items)
                    for nf, txt, vec in zip(missing_nfs, texts, vecs):
                        cached[nf["id"]] = {"texto_indexado": txt, "vetor": vec, "modelo": gem_model}
                    return cached, target_model, client
            elif target_model:
                return cached, target_model, client

        cached = get_movimento_embeddings(modelo=LOCAL_MODEL_NAME)
        missing_nfs = [nf for nf in nfs if nf["id"] not in cached]
        if missing_nfs:
            items = []
            for nf in missing_nfs:
                txt = _build_nf_document_text(nf)
                vec = _compute_local_embedding(txt)
                items.append((nf["id"], txt, vec, LOCAL_MODEL_NAME))
                cached[nf["id"]] = {"texto_indexado": txt, "vetor": vec, "modelo": LOCAL_MODEL_NAME}
            save_movimento_embeddings_batch(items)

        return cached, LOCAL_MODEL_NAME, None

    def _buscar_simples(self, pergunta: str, nfs: list, top_k: int = 12):
        intent = self._parse_query_intent(pergunta)
        candidates = list(nfs)

        if intent["year"]:
            candidates = [
                nf for nf in candidates
                if _extract_year_from_date(nf.get("data_emissao")) == intent["year"]
            ]

        keywords = intent["keywords"]

        if keywords:
            scored = []
            kw_stems = [_stem_pt(k) for k in keywords]
            for nf in candidates:
                searchable = _normalize(
                    f"{nf.get('numero_documento', '')} {nf.get('descricao', '')} "
                    f"{nf.get('categoria', '')} {nf.get('fornecedor', '')} {nf.get('faturado', '')}"
                )
                doc_tokens = set(searchable.split())
                doc_stems = {_stem_pt(t) for t in doc_tokens}

                hits = 0.0
                for kw, st in zip(keywords, kw_stems):
                    if kw in doc_tokens:
                        hits += 1.0
                    elif st in doc_stems or (len(st) >= 4 and st in searchable):
                        hits += 0.85

                if hits > 0:
                    ratio = min(1.0, hits / max(1, len(keywords)))
                    scored.append((ratio, nf))

            if intent["order"] == "desc":
                scored.sort(key=lambda x: (-float(x[1].get("valor_total") or 0), -x[0]))
            elif intent["order"] == "asc":
                scored.sort(key=lambda x: (float(x[1].get("valor_total") or 0), -x[0]))
            else:
                scored.sort(key=lambda x: (-x[0], str(x[1].get("data_emissao") or "")), reverse=False)
                scored.sort(key=lambda x: x[0], reverse=True)

            matched_all = scored
        else:
            if intent["order"] == "desc":
                candidates.sort(key=lambda x: float(x.get("valor_total") or 0), reverse=True)
            elif intent["order"] == "asc":
                candidates.sort(key=lambda x: float(x.get("valor_total") or 0))
            matched_all = [(1.0, nf) for nf in candidates]

        total_encontradas = len(matched_all)
        valor_total_encontrado = sum(float(nf.get("valor_total") or 0) for _, nf in matched_all)

        effective_limit = intent["limit"] if intent["limit"] else top_k
        if intent["order"] and intent["limit"]:
            matched_slice = matched_all[:effective_limit]
            total_encontradas = len(matched_slice)
            valor_total_encontrado = sum(float(nf.get("valor_total") or 0) for _, nf in matched_slice)
        else:
            matched_slice = matched_all[:effective_limit]

        notas_out = []
        for score, nf in matched_slice:
            notas_out.append({
                "id": nf["id"],
                "numero_documento": nf.get("numero_documento") or str(nf["id"]),
                "fornecedor": nf.get("fornecedor") or "Não informado",
                "faturado": nf.get("faturado") or "Não informado",
                "data_emissao": nf.get("data_emissao") or "",
                "valor_total": float(nf.get("valor_total") or 0),
                "categoria": nf.get("categoria") or "NÃO CLASSIFICADO",
                "descricao": nf.get("descricao") or "",
                "similaridade": round(score, 4),
                "similaridade_pct": round(score * 100, 1),
            })

        return notas_out, total_encontradas, valor_total_encontrado, matched_all, intent

    def _buscar_semantico(self, pergunta: str, nfs: list, custom_api_key=None, top_k: int = 10):
        intent = self._parse_query_intent(pergunta)
        candidates = list(nfs)

        if intent["year"]:
            candidates = [
                nf for nf in candidates
                if _extract_year_from_date(nf.get("data_emissao")) == intent["year"]
            ]

        if not candidates:
            return [], 0, 0.0, [], intent, LOCAL_MODEL_NAME

        if intent["order"] and not intent["keywords"]:
            if intent["order"] == "desc":
                candidates.sort(key=lambda x: float(x.get("valor_total") or 0), reverse=True)
            else:
                candidates.sort(key=lambda x: float(x.get("valor_total") or 0))
            lim = intent["limit"] or top_k
            selected = [(1.0, nf) for nf in candidates[:lim]]
            notas_out = [
                {
                    "id": nf["id"],
                    "numero_documento": nf.get("numero_documento") or str(nf["id"]),
                    "fornecedor": nf.get("fornecedor") or "Não informado",
                    "faturado": nf.get("faturado") or "Não informado",
                    "data_emissao": nf.get("data_emissao") or "",
                    "valor_total": float(nf.get("valor_total") or 0),
                    "categoria": nf.get("categoria") or "NÃO CLASSIFICADO",
                    "descricao": nf.get("descricao") or "",
                    "similaridade": 1.0,
                    "similaridade_pct": 100.0,
                }
                for _, nf in selected
            ]
            total_val = sum(n["valor_total"] for n in notas_out)
            return notas_out, len(notas_out), total_val, selected, intent, LOCAL_MODEL_NAME

        cached, model_used, active_client = self._ensure_embeddings_for_nfs(candidates, custom_api_key=custom_api_key)

        if active_client and model_used != LOCAL_MODEL_NAME:
            q_vecs, _ = self._embed_texts_with_gemini(active_client, [pergunta])
            query_vec = q_vecs[0] if q_vecs else None
            if not query_vec:
                cached = get_movimento_embeddings(modelo=LOCAL_MODEL_NAME)
                if len(cached) < len(candidates):
                    self.reindexar_embeddings(custom_api_key=None, force=False)
                    cached = get_movimento_embeddings(modelo=LOCAL_MODEL_NAME)
                model_used = LOCAL_MODEL_NAME
                query_vec = _compute_local_embedding(pergunta)
        else:
            query_vec = _compute_local_embedding(pergunta)

        scored = []
        for nf in candidates:
            entry = cached.get(nf["id"])
            if not entry:
                continue
            sim = _cosine_similarity(query_vec, entry["vetor"])
            scored.append((sim, nf))

        scored.sort(key=lambda x: x[0], reverse=True)

        min_threshold = 0.45 if model_used != LOCAL_MODEL_NAME else 0.25
        relevant = [item for item in scored if item[0] >= min_threshold]

        if intent["order"] == "desc":
            relevant.sort(key=lambda x: float(x[1].get("valor_total") or 0), reverse=True)
        elif intent["order"] == "asc":
            relevant.sort(key=lambda x: float(x[1].get("valor_total") or 0))

        effective_limit = intent["limit"] if intent["limit"] else top_k
        matched_slice = relevant[:effective_limit]

        total_encontradas = len(relevant) if not (intent["order"] and intent["limit"]) else len(matched_slice)
        valor_total_encontrado = sum(
            float(nf.get("valor_total") or 0)
            for _, nf in (relevant if not (intent["order"] and intent["limit"]) else matched_slice)
        )

        notas_out = []
        for sim, nf in matched_slice:
            notas_out.append({
                "id": nf["id"],
                "numero_documento": nf.get("numero_documento") or str(nf["id"]),
                "fornecedor": nf.get("fornecedor") or "Não informado",
                "faturado": nf.get("faturado") or "Não informado",
                "data_emissao": nf.get("data_emissao") or "",
                "valor_total": float(nf.get("valor_total") or 0),
                "categoria": nf.get("categoria") or "NÃO CLASSIFICADO",
                "descricao": nf.get("descricao") or "",
                "similaridade": round(sim, 4),
                "similaridade_pct": round(sim * 100, 1),
            })

        return notas_out, total_encontradas, valor_total_encontrado, relevant, intent, model_used

    def _build_fallback_response(
        self,
        pergunta: str,
        modo: str,
        notas: list,
        total_encontradas: int,
        valor_total_encontrado: float,
        all_matched: list,
    ) -> str:
        modo_desc = (
            "RAG Semântico (embeddings + similaridade de cosseno)"
            if modo == "semantico"
            else "RAG Simples (busca lexical/estruturada no banco de dados)"
        )

        if total_encontradas == 0:
            return (
                f'Resumo da busca ({modo_desc}) para "{pergunta}":\n'
                f"• Nenhuma nota fiscal correspondente foi encontrada no banco de dados.\n"
                f"• Dica: tente reformular a pergunta ou utilizar a Busca Semântica para encontrar termos relacionados."
            )

        fornecedores_unicos = []
        seen_f = set()
        for _, nf in all_matched:
            forn = nf.get("fornecedor") or "Não informado"
            if forn not in seen_f:
                seen_f.add(forn)
                fornecedores_unicos.append(forn)

        forn_str = ", ".join(fornecedores_unicos[:5])
        if len(fornecedores_unicos) > 5:
            forn_str += f" e mais {len(fornecedores_unicos) - 5} fornecedor(es)"

        linhas = [
            f'Resumo da busca ({modo_desc}) para "{pergunta}":',
            f"• {total_encontradas} nota(s) fiscal(is) encontrada(s), totalizando {_format_brl(valor_total_encontrado)}.",
            f"• Fornecedores envolvidos: {forn_str}.",
            "",
            "Principais registros (top 5):",
        ]

        for idx, n in enumerate(notas[:5], start=1):
            sim_info = f" [similaridade: {n['similaridade_pct']}%]" if modo == "semantico" else ""
            linhas.append(
                f"{idx}. NF {n['numero_documento']} — {n['fornecedor']} "
                f"({_format_brl(n['valor_total'])} em {n['data_emissao']}){sim_info}"
            )

        return "\n".join(linhas)

    def _gerar_resposta_llm(
        self,
        pergunta: str,
        modo: str,
        notas: list,
        total_base: int,
        total_encontradas: int,
        valor_total_encontrado: float,
        all_matched: list,
        custom_api_key=None,
    ):
        client, _ = self._get_client(override_key=custom_api_key)
        if not client:
            return (
                self._build_fallback_response(
                    pergunta, modo, notas, total_encontradas, valor_total_encontrado, all_matched
                ),
                "Agente Local (Resumo Estruturado)",
            )

        modo_desc = (
            "RAG Semântico (Embeddings + Similaridade de Cosseno)"
            if modo == "semantico"
            else "RAG Simples (Busca Lexical/Estruturada)"
        )

        contexto_linhas = []
        for idx, n in enumerate(notas[:15], start=1):
            contexto_linhas.append(
                f"{idx}. NF {n['numero_documento']} | Data: {n['data_emissao']} | "
                f"Valor: {_format_brl(n['valor_total'])} | Categoria: {n['categoria']} | "
                f"Fornecedor: {n['fornecedor']} | Descrição: {n['descricao']}"
                + (f" | Similaridade: {n['similaridade_pct']}%" if modo == "semantico" else "")
            )

        contexto_str = "\n".join(contexto_linhas) if contexto_linhas else "Nenhuma nota fiscal encontrada."

        prompt = f"""Você é o Agente Inteligente Financeiro do sistema FINEASY (UniRV).
Responda à pergunta do usuário com base EXCLUSIVAMENTE nos dados recuperados do banco de dados abaixo via {modo_desc}.

Pergunta do usuário: "{pergunta}"

Estatísticas exatas da consulta no banco:
- Total de NFs cadastradas na base: {total_base}
- Total de NFs correspondentes à consulta: {total_encontradas}
- Valor total somado das NFs correspondentes: {_format_brl(valor_total_encontrado)}

Principais notas fiscais recuperadas:
{contexto_str}

Instruções para sua resposta:
1. Responda em português do Brasil, de forma clara, objetiva e profissional.
2. Informe os totais exatos (quantidade de notas e soma em R$), fornecedores principais e destaque os registros mais relevantes (top 5) com número da NF, fornecedor, valor e data.
3. NÃO invente valores, fornecedores ou notas fiscais que não estejam nos dados acima.
4. Use listas curtas com marcadores (• ou 1, 2, 3) para facilitar a leitura.
"""

        models_to_try = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"]
        for model_name in models_to_try:
            try:
                from google.genai import types

                resp = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(temperature=0.2),
                )
                if resp and resp.text:
                    return resp.text.strip(), f"Google Gemini ({model_name})"
            except Exception:
                continue

        return (
            self._build_fallback_response(
                pergunta, modo, notas, total_encontradas, valor_total_encontrado, all_matched
            ),
            "Agente Local (Fallback Estruturado)",
        )

    def consultar(self, pergunta: str, modo: str = "simples", top_k: int = 10, custom_api_key=None) -> dict:
        t0 = time.perf_counter()
        pergunta_clean = (pergunta or "").strip()
        modo_clean = (modo or "simples").strip().lower()
        if modo_clean not in ("simples", "semantico"):
            modo_clean = "simples"

        nfs = get_all_movimentos_for_rag()
        total_base = len(nfs)

        if modo_clean == "semantico":
            notas, total_enc, val_total, all_matched, intent, model_emb = self._buscar_semantico(
                pergunta_clean, nfs, custom_api_key=custom_api_key, top_k=top_k
            )
            modo_label = "Semântico (Embeddings)"
            limiar_pct = 45.0 if (model_emb and model_emb != LOCAL_MODEL_NAME) else 25.0
        else:
            notas, total_enc, val_total, all_matched, intent = self._buscar_simples(
                pergunta_clean, nfs, top_k=top_k
            )
            modo_label = "Simples (Palavras-chave)"
            model_emb = None
            limiar_pct = None

        rag_stats = get_rag_stats()

        resposta_llm, fonte_resposta = self._gerar_resposta_llm(
            pergunta=pergunta_clean,
            modo=modo_clean,
            notas=notas,
            total_base=total_base,
            total_encontradas=total_enc,
            valor_total_encontrado=val_total,
            all_matched=all_matched,
            custom_api_key=custom_api_key,
        )

        tempo_ms = int((time.perf_counter() - t0) * 1000)

        return {
            "pergunta": pergunta_clean,
            "modo": modo_clean,
            "modo_label": modo_label,
            "resposta_llm": resposta_llm,
            "fonte_resposta": fonte_resposta,
            "modelo_embedding": model_emb,
            "total_base": total_base,
            "total_encontradas": total_enc,
            "valor_total_encontrado": round(val_total, 2),
            "tempo_ms": tempo_ms,
            "auditoria": {
                "tokens_buscados": intent.get("keywords", []),
                "ano_filtrado": intent.get("year"),
                "ordenacao": intent.get("order"),
                "limiar_similaridade_pct": limiar_pct,
                "total_embeddings_base": rag_stats.get("total_embeddings", 0),
            },
            "notas": notas,
        }

    def comparar(self, pergunta: str, top_k: int = 8, custom_api_key=None) -> dict:
        """Executa RAG Simples e RAG Semântico lado a lado para a mesma pergunta."""
        res_simples = self.consultar(pergunta=pergunta, modo="simples", top_k=top_k, custom_api_key=custom_api_key)
        res_semantico = self.consultar(pergunta=pergunta, modo="semantico", top_k=top_k, custom_api_key=custom_api_key)
        return {
            "pergunta": (pergunta or "").strip(),
            "simples": res_simples,
            "semantico": res_semantico,
        }

    def get_status(self, custom_api_key=None) -> dict:
        stats = get_rag_stats()
        client, _ = self._get_client(override_key=custom_api_key)
        return {
            **stats,
            "has_gemini_key": bool(client),
        }
