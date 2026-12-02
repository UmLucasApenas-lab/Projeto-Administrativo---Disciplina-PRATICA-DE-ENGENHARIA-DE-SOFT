"""
Seed script para popular o banco de dados do FINEASY com 200 Notas Fiscais realistas
do agronegócio (2024, 2025 e 2026), incluindo fornecedores, faturados, classificações
e parcelas, pronto para consultas de RAG Simples e RAG Semântico (Embeddings).
"""

import os
import sys
import random
import datetime

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from utils.database import (
    init_db,
    get_db_connection,
    find_pessoa_by_doc_or_name,
    find_classificacao_by_desc,
    save_pessoa,
    save_classificacao,
    save_movimento_completo,
)

FORNECEDORES = [
    ("AgroCombustíveis Cerrado Ltda", "Posto Cerrado Agro", "12.345.678/0001-91"),
    ("PetroDiesel Sudoeste Distribuidora S.A.", "PetroDiesel Agro", "23.456.789/0001-82"),
    ("Fertilizantes Rio Verde Ltda", "FertiVerde", "34.567.890/0001-73"),
    ("NutriSolo Adubos e Corretivos S.A.", "NutriSolo", "45.678.901/0001-64"),
    ("Sementes Planalto Genética S.A.", "Planalto Sementes", "56.789.012/0001-55"),
    ("AgroSementes Goiás Ltda", "AgroSementes GO", "67.890.123/0001-46"),
    ("Defensivos & Proteção Agrícola Ltda", "DefensAgro", "78.901.234/0001-37"),
    ("Frete & Logística Agro Ltda", "FreteAgro", "89.012.345/0001-28"),
    ("Transportadora Grãos do Cerrado Ltda", "TransGrãos", "90.123.456/0001-19"),
    ("Seguradora Rural Brasil S.A.", "RuralSeguros", "11.223.344/0001-50"),
    ("ProtegeSafra Corretora de Seguros Ltda", "ProtegeSafra", "22.334.455/0001-61"),
    ("Peças & Tratores Centro-Oeste Ltda", "Centro-Oeste Máquinas", "33.445.566/0001-72"),
    ("Oficina Agrícola Bandeirantes Ltda", "Bandeirantes Diesel", "44.556.677/0001-83"),
    ("RH Campo & Safra Serviços Ltda", "CampoRH", "55.667.788/0001-94"),
    ("Gestão de Pessoal Agrícola Ltda", "AgroPessoal", "66.778.899/0001-05"),
    ("Energia & Infraestrutura Rural S.A.", "EnergiaRural", "77.889.900/0001-16"),
    ("Silos & Armazenagem Sudoeste Ltda", "Silos Sudoeste", "88.990.011/0001-27"),
    ("Consultoria Contábil e Fiscal Agro Ltda", "AgroContábil", "99.001.122/0001-38"),
    ("Fazenda Tech Sistemas & Drones Ltda", "FazendaTech", "10.987.654/0001-49"),
    ("Cooperativa Agrícola Sudoeste Goiano", "CoopSudoeste", "21.876.543/0001-50"),
]

FATURADOS = [
    ("Fazenda Santa Helena Agropecuária Ltda", "Fazenda Santa Helena", "31.415.926/0001-01"),
    ("Agropecuária Boa Esperança S.A.", "Boa Esperança Agro", "41.526.374/0001-02"),
    ("João Carlos Pereira - Produtor Rural", "Fazenda São José", "123.456.789-00"),
    ("Maria Aparecida Oliveira - Produtora Rural", "Estância Primavera", "234.567.890-11"),
]

TEMPLATES_NF = [
    (
        "MANUTENÇÃO E OPERAÇÃO",
        [0, 1],
        [
            "ÓLEO DIESEL S10 5.000L PARA ABASTECIMENTO DE FROTA AGRÍCOLA, ÓLEO LUBRIFICANTE 15W40",
            "COMBUSTÍVEL DIESEL S500 3.500L E GRAXA DE LÍTIO PARA COLHEITADEIRA",
            "ÓLEO DIESEL S10 4.200L, ÓLEO HIDRÁULICO ISO VG 68 E LUBRIFICANTE TRANSMISSÃO",
            "ABASTECIMENTO ÓLEO DIESEL S10 2.800L E LUBRIFICANTES SINTÉTICOS PARA TRATORES",
            "ÓLEO LUBRIFICANTE MOTOR DIESEL 200L, FLUIDO DE FREIO E FILTRO SEPARADOR DE ÁGUA",
        ],
        (4500.0, 38000.0),
        24,
    ),
    (
        "INSUMOS AGRÍCOLAS",
        [2, 3, 19],
        [
            "FERTILIZANTE NPK 04-14-08 GRANULADO 40 TONELADAS PARA PLANTIO DE SOJA",
            "ADUBO FERTILIZANTE UREIA AGRÍCOLA 45% NITROGÊNIO 25 TONELADAS",
            "FERTILIZANTE CLORETO DE POTÁSSIO KCL 60% 30 TONELADAS E CALCÁRIO DOLOMÍTICO",
            "FERTILIZANTE MAP 11-52-00 FOSFATADO 20 TONELADAS PARA ADUBAÇÃO DE BASE",
            "ADUBO FOLIAR MICRONUTRIENTES BORO MANGANÊS E FERTILIZANTE LÍQUIDO",
        ],
        (12000.0, 135000.0),
        26,
    ),
    (
        "INSUMOS AGRÍCOLAS",
        [4, 5, 19],
        [
            "SEMENTES DE SOJA TRANSGÊNICA CERTIFICADA INTACTA RR2 PRO 120 SACAS",
            "SEMENTE DE SOJA CULTIVAR BRS 7581 TRATADA INDUSTRIALMENTE 85 SACAS",
            "SEMENTES DE SOJA ALTA PRODUTIVIDADE SAFRA VERÃO 150 SACAS 40KG",
            "SEMENTES DE MILHO HÍBRIDO SAFRINHA BT PRO3 90 SACAS TRATADAS",
            "SEMENTES DE SOJA CERTIFICADA CICLO PRECOCE E INOCULANTE BIOLÓGICO",
        ],
        (15000.0, 98000.0),
        24,
    ),
    (
        "INSUMOS AGRÍCOLAS",
        [6, 19],
        [
            "DEFENSIVO AGRÍCOLA HERBICIDA GLIFOSATO 480 SL 600 LITROS",
            "FUNGICIDA SISTÊMICO PARA FERRUGEM ASIÁTICA DA SOJA 250 LITROS",
            "INSETICIDA AGRÍCOLA CONTROLE DE LAGARTA E PERCEVEJO 180 LITROS",
            "ADJUVANTE ESPALHANTE ADESIVO E HERBICIDA PRÉ-EMERGENTE SOJA/MILHO",
        ],
        (6800.0, 62000.0),
        16,
    ),
    (
        "SERVIÇOS OPERACIONAIS",
        [7, 8],
        [
            "FRETE E TRANSPORTE RODOVIÁRIO DE GRÃOS SOJA FAZENDA ATÉ ARMAZÉM RIO VERDE",
            "SERVIÇO DE FRETE E TRANSPORTE DE FERTILIZANTES E INSUMOS AGRÍCOLAS",
            "SERVIÇO DE COLHEITA MECANIZADA SOJA, DESLOCAMENTO E TRANSPORTE INTERNO",
            "TRANSPORTE RODOVIÁRIO CARGA DE MILHO SAFRINHA E LOGÍSTICA DE ESCOAMENTO",
            "FRETE PESADO PRANCHA PARA TRANSPORTE DE COLHEITADEIRA E PLANTADEIRA",
        ],
        (5200.0, 44000.0),
        26,
    ),
    (
        "SEGUROS E PROTEÇÃO",
        [9, 10],
        [
            "SEGURO AGRÍCOLA MULTIRRISCO LAVOURA DE SOJA PROTEÇÃO GRANIZO E SECA",
            "APÓLICE DE SEGURO AGRÍCOLA SAFRA MILHO COBERTURA CLIMÁTICA TOTAL",
            "SEGURO DE MAQUINÁRIO AGRÍCOLA TRATORES COLHEITADEIRAS E PULVERIZADORES",
            "SEGURO PATRIMONIAL RURAL GALPÕES SILOS E BENFEITORIAS DA FAZENDA",
        ],
        (8500.0, 56000.0),
        16,
    ),
    (
        "RECURSOS HUMANOS",
        [13, 14],
        [
            "FOLHA DE PAGAMENTO DE FUNCIONÁRIOS RURAIS, OPERADORES DE MÁQUINAS E ENCARGOS",
            "CONTRATAÇÃO DE PESSOAL TEMPORÁRIO PARA SAFRA E MÃO DE OBRA ESPECIALIZADA",
            "SERVIÇO DE RECRUTAMENTO, CONTRATAÇÃO DE PESSOAL E TREINAMENTO NR-31 RURAL",
            "PAGAMENTO DE FUNCIONÁRIOS DIARISTAS, AUXILIARES DE CAMPO E BENEFÍCIOS",
            "FORNECIMENTO DE EPIs, EXAMES OCUPACIONAIS ASO E GESTÃO DE FOLHA DE PESSOAL",
        ],
        (4200.0, 48000.0),
        18,
    ),
    (
        "MANUTENÇÃO E OPERAÇÃO",
        [11, 12],
        [
            "MANUTENÇÃO PREVENTIVA DE COLHEITADEIRA JOHN DEERE, FILTROS E CORREIAS",
            "PEÇAS DE REPOSIÇÃO TRATOR CASE MAGNUM: ROLAMENTOS, RETENTORES E BICOS",
            "PNEUS AGRÍCOLAS RADIAIS PARA PULVERIZADOR AUTOPROPELIDO E BALANCEAMENTO",
            "REVISÃO SISTEMA HIDRÁULICO PLANTADEIRA 24 LINHAS E SUBSTITUIÇÃO DE DISCOS",
            "CALIBRAÇÃO DE BICOS PULVERIZADORES E REPARO DE BOMBA INJETORA DIESEL",
        ],
        (1200.0, 34000.0),
        18,
    ),
    (
        "INFRAESTRUTURA E UTILIDADES",
        [15, 16],
        [
            "ENERGIA ELÉTRICA RURAL TRIFÁSICA PIVÔ CENTRAL DE IRRIGAÇÃO E SECADOR",
            "SERVIÇO DE ARMAZENAGEM, LIMPEZA E SECAGEM DE GRÃOS EM SILO METÁLICO",
            "MANUTENÇÃO DE REDE ELÉTRICA RURAL, TRANSFORMADOR E BOMBA SUBMERSA",
            "CONECTIVIDADE INTERNET SATÉLITE RURAL E MONITORAMENTO METEOROLÓGICO",
        ],
        (1800.0, 29000.0),
        10,
    ),
    (
        "ADMINISTRATIVAS",
        [17, 18],
        [
            "HONORÁRIOS DE CONTABILIDADE RURAL, LIVRO CAIXA PRODUTOR E ASSESSORIA FISCAL",
            "ASSINATURA ANUAL SOFTWARE DE GESTÃO AGRÍCOLA E TELEMETRIA DE FROTA",
            "SERVIÇOS DE CONSULTORIA AMBIENTAL CAR, OUTORGA DE ÁGUA E LICENCIAMENTO",
            "MATERIAL DE ESCRITÓRIO, CERTIFICADO DIGITAL E-CNPJ E DOCUMENTAÇÃO FISCAL",
        ],
        (450.0, 14500.0),
        10,
    ),
    (
        "IMPOSTOS E TAXAS",
        [17],
        [
            "GUIA DE RECOLHIMENTO ITR IMPOSTO TERRITORIAL RURAL EXERCÍCIO FISCAL",
            "CONTRIBUIÇÃO FUNRURAL E TAXAS DE INSPEÇÃO SANITÁRIA VEGETAL",
            "LICENCIAMENTO DE FROTA AGRÍCOLA, TAXAS AMBIENTAIS E EMOLUMENTOS",
        ],
        (950.0, 22000.0),
        6,
    ),
    (
        "INVESTIMENTOS",
        [11, 18],
        [
            "AQUISIÇÃO DE DRONE AGRÍCOLA DE PULVERIZAÇÃO E MAPEAMENTO NDVI",
            "IMPLEMENTO AGRÍCOLA GRADE ARADORA PESADA E SUBSOLADOR 9 HASTES",
            "SISTEMA DE ENERGIA SOLAR FOTOVOLTAICA 75KWP PARA SEDE DA FAZENDA",
        ],
        (45000.0, 192000.0),
        6,
    ),
]


def _ensure_fornecedores_and_faturados():
    forn_ids = []
    for razao, fantasia, cnpj in FORNECEDORES:
        p = find_pessoa_by_doc_or_name(cnpj_cpf=cnpj, nome=razao)
        if p:
            forn_ids.append(p["id"])
        else:
            pid = save_pessoa({
                "tipo": "FORNECEDOR",
                "razao_social_nome": razao,
                "fantasia": fantasia,
                "cnpj_cpf": cnpj,
                "email": f"contato@{fantasia.lower().replace(' ', '').replace('-', '')}.com.br",
                "telefone": "(64) 3621-4000",
            })
            forn_ids.append(pid)

    fat_ids = []
    for nome, fantasia, doc in FATURADOS:
        p = find_pessoa_by_doc_or_name(cnpj_cpf=doc, nome=nome)
        if p:
            fat_ids.append(p["id"])
        else:
            pid = save_pessoa({
                "tipo": "FATURADO",
                "razao_social_nome": nome,
                "fantasia": fantasia,
                "cnpj_cpf": doc,
                "email": "financeiro@fazendasantahelena.agr.br",
                "telefone": "(64) 99988-1020",
            })
            fat_ids.append(pid)

    return forn_ids, fat_ids


def _get_classif_map():
    cats = {}
    for cat_name in [
        "INSUMOS AGRÍCOLAS",
        "MANUTENÇÃO E OPERAÇÃO",
        "RECURSOS HUMANOS",
        "SERVIÇOS OPERACIONAIS",
        "INFRAESTRUTURA E UTILIDADES",
        "ADMINISTRATIVAS",
        "SEGUROS E PROTEÇÃO",
        "IMPOSTOS E TAXAS",
        "INVESTIMENTOS",
    ]:
        c = find_classificacao_by_desc(cat_name, tipo="DESPESA")
        if c:
            cats[cat_name] = c["id"]
        else:
            cats[cat_name] = save_classificacao({"tipo": "DESPESA", "descricao": cat_name})
    return cats


def _random_date_for_year(rng: random.Random, year: int) -> str:
    start = datetime.date(year, 1, 5)
    end = datetime.date(year, 11, 28) if year == 2026 else datetime.date(year, 12, 20)
    delta = (end - start).days
    dt = start + datetime.timedelta(days=rng.randint(0, delta))
    return dt.isoformat()


def seed_200_nfs(target_total: int = 200, reset: bool = False) -> dict:
    """
    Garante que o banco possua `target_total` (padrão 200) Notas Fiscais ativas.
    Retorna estatísticas do processo de seed.
    """
    init_db()
    conn = get_db_connection()
    cur = conn.cursor()

    if reset:
        cur.execute("DELETE FROM movimento_embeddings")
        cur.execute("DELETE FROM parcela_contas")
        cur.execute("DELETE FROM movimento_classificacoes")
        cur.execute("DELETE FROM movimento_produtos")
        cur.execute("DELETE FROM movimento_contas")
        conn.commit()

    cur.execute("SELECT COUNT(*) AS total FROM movimento_contas WHERE status = 'ATIVO'")
    existing = int(cur.fetchone()["total"])
    conn.close()

    if existing >= target_total:
        return {"inserted": 0, "total": existing, "message": f"Banco já possui {existing} NFs ativas."}

    to_insert = target_total - existing
    forn_ids, fat_ids = _ensure_fornecedores_and_faturados()
    classif_map = _get_classif_map()

    rng = random.Random(20261202)

    weighted_pool = []
    for tpl in TEMPLATES_NF:
        weighted_pool.extend([tpl] * tpl[4])
    rng.shuffle(weighted_pool)

    years_pool = ([2024] * 76) + ([2025] * 94) + ([2026] * 30)
    rng.shuffle(years_pool)

    used_nf_nums = set()
    inserted = 0

    for i in range(to_insert):
        cat_name, f_idxs, descricoes, (vmin, vmax), _ = weighted_pool[i % len(weighted_pool)]
        year = years_pool[i % len(years_pool)]

        if i == 0:
            valor = 385.50
            cat_name = "ADMINISTRATIVAS"
            f_idxs = [17]
            desc = "MATERIAL DE ESCRITÓRIO E PAPELARIA PARA CONTROLE DE SAFRA"
        elif i == 1:
            valor = 442.80
            cat_name = "MANUTENÇÃO E OPERAÇÃO"
            f_idxs = [11]
            desc = "FILTRO DE AR SECUNDÁRIO E ABRAÇADEIRAS PARA TRATOR AGRÍCOLA"
        elif i == 2:
            valor = 498.00
            cat_name = "ADMINISTRATIVAS"
            f_idxs = [17]
            desc = "RENOVAÇÃO DE CERTIFICADO DIGITAL E-CPF PRODUTOR RURAL"
        elif i == 3:
            valor = 194850.00
            cat_name = "INVESTIMENTOS"
            f_idxs = [18]
            desc = "SISTEMA DE ENERGIA SOLAR FOTOVOLTAICA 75KWP PARA SEDE E SILOS DA FAZENDA"
        elif i == 4:
            valor = 178400.00
            cat_name = "INSUMOS AGRÍCOLAS"
            f_idxs = [2]
            desc = "FERTILIZANTE NPK 04-14-08 GRANULADO 65 TONELADAS SAFRA SOJA"
        elif i == 5:
            valor = 162900.00
            cat_name = "INVESTIMENTOS"
            f_idxs = [18]
            desc = "AQUISIÇÃO DE DRONE AGRÍCOLA DE PULVERIZAÇÃO ALTA CAPACIDADE 40L"
        else:
            valor = round(rng.uniform(vmin, vmax), 2)
            desc = rng.choice(descricoes)

        while True:
            nf_num = str(rng.randint(100100, 989999))
            if nf_num not in used_nf_nums:
                used_nf_nums.add(nf_num)
                break

        data_emissao = _random_date_for_year(rng, year)
        emissao_dt = datetime.date.fromisoformat(data_emissao)

        num_parcelas = rng.choice([1, 1, 1, 2, 3])
        parcelas = []
        val_parc = round(valor / num_parcelas, 2)
        for p_idx in range(1, num_parcelas + 1):
            venc_dt = emissao_dt + datetime.timedelta(days=30 * p_idx)
            p_val = val_parc if p_idx < num_parcelas else round(valor - val_parc * (num_parcelas - 1), 2)
            parcelas.append({
                "numero_parcela": p_idx,
                "data_vencimento": venc_dt.isoformat(),
                "valor": p_val,
            })

        fornecedor_id = forn_ids[rng.choice(f_idxs)]
        faturado_id = rng.choice(fat_ids)
        classif_id = classif_map[cat_name]

        save_movimento_completo({
            "tipo": "APAGAR",
            "numero_documento": nf_num,
            "descricao": desc,
            "data_emissao": data_emissao,
            "valor_total": valor,
            "pessoa_fornecedor_id": fornecedor_id,
            "pessoa_faturado_id": faturado_id,
            "classificacoes": [{"classificacao_id": classif_id, "valor": valor, "percentual": 100.0}],
            "parcelas": parcelas,
        })
        inserted += 1

    return {
        "inserted": inserted,
        "total": existing + inserted,
        "message": f"{inserted} NFs inseridas com sucesso. Total atual: {existing + inserted}.",
    }


if __name__ == "__main__":
    reset_flag = "--reset" in sys.argv
    stats = seed_200_nfs(target_total=200, reset=reset_flag)
    print(f"[SEED] {stats['message']}")
