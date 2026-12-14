#!/usr/bin/env python3
"""Gera public/data/cursos.json a partir do Guia da Candidatura da DGES.

Uso:
    pip install xlrd
    # uma vez por ano, quando a DGES/IES publicar o novo guia:
    python3 scripts/atualizar_dados.py --ano 2026 [--cache .cache/dges]
    # depois de cada fase do concurso (agosto, setembro, outubro), só os resultados:
    python3 scripts/atualizar_dados.py --ano 2026 --so-resultados

Passos:
 1. Lê o índice de cursos (indcurso.asp) e descarrega a página de cada par
    instituição/curso (provas de ingresso, pesos, mínimos, estatísticas).
 2. Lê o índice por distrito para saber onde fica cada instituição.
 3. Lê os resultados das 3 fases do concurso nacional desse ano (vagas,
    colocados, nota do último colocado e sobras de cada curso). Fontes, por
    ordem: ficheiro oficial cna{AA}_{F}f_resultados.xls da DGES; a cópia desse
    ficheiro no Internet Archive (a DGES passou a IES em 2026 e retirou-os);
    as tabelas de universidade.pt, que reproduzem os resultados oficiais
    (na 1.ª fase de 2026 coincidem com o ficheiro da DGES em todos os cursos).
"""
import argparse, html, itertools, json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = "https://www.dges.gov.pt/guias/"
LETRAS = "A B C D E F G H I J L M N O P Q R S T U V X Z".split()
UA = {"User-Agent": "Mozilla/5.0 (calculadora de medias - dados publicos DGES)"}


def get(url, tries=5):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except Exception:
            time.sleep(2 + 3 * i)
    return None


def cached(cache, name, url, tries=5):
    fn = os.path.join(cache, name)
    if os.path.exists(fn) and os.path.getsize(fn) > 1500:
        return open(fn, "rb").read()
    data = get(url, tries)
    if data:
        os.makedirs(os.path.dirname(fn), exist_ok=True)
        open(fn, "wb").write(data)
        time.sleep(0.2)
    return data


def dec(b):
    return b.decode("cp1252", errors="replace").replace("\r", "")


def clean(fragment):
    t = re.sub(r"<[^>]+>", "", fragment)
    return re.sub(r"\s+", " ", html.unescape(t).replace("\xa0", " ")).strip()


def section(s, name):
    m = re.search(r"<h2[^>]*>\s*" + re.escape(name) + r"\s*</h2>(.*?)(?=<h2|<a name='lev|$)", s, re.S)
    return m.group(1) if m else None


def lines(fragment):
    return [x for x in (clean(p) for p in re.split(r"<br\s*/?>", fragment)) if x]


PROVA = re.compile(r"^(\d\d)\s+(.*?)\s*(?:\((\d+(?:[.,]\d+)?)%\))?$")


def parse_provas(frag):
    """Devolve lista de elencos; cada elenco = lista de [codigo, peso|None]."""
    ls = lines(frag)
    # pesos que a DGES partiu para a linha seguinte: "17 Mat. Apl. ..." + "(25%)"
    fixed = []
    for x in ls:
        m = re.fullmatch(r"\((\d+(?:[.,]\d+)?)%\)", x)
        if m and fixed and PROVA.match(fixed[-1]) and "%" not in fixed[-1]:
            fixed[-1] = fixed[-1] + f" ({m.group(1)}%)"
        else:
            fixed.append(x)
    ls = fixed
    if not ls or not re.match(r"^\d\d ", ls[0]) and not ls[0].endswith(":"):
        return None  # "consultar a instituição"

    if ls[0].lower().startswith("um dos seguintes conjuntos"):
        groups, cur = [], []
        for x in ls[1:]:
            if x == "ou":
                groups.append(cur); cur = []
            else:
                cur.append(x)
        groups.append(cur)
    else:
        groups = [ls]

    elencos = []
    for g in groups:
        base, blocks, mode = [], [], None  # blocks: (k, [provas])
        for x in g:
            low = x.lower()
            if low == "e":
                mode = None; continue
            m = re.match(r"^(uma|duas|três|tres) das seguintes provas", low)
            if m:
                k = {"uma": 1, "duas": 2, "três": 3, "tres": 3}[m.group(1)]
                blocks.append((k, [])); mode = "block"; continue
            p = PROVA.match(x)
            if not p:
                continue
            item = [p.group(1), float(p.group(3).replace(",", ".")) if p.group(3) else None]
            (blocks[-1][1] if mode == "block" else base).append(item)
        combos = [base]
        for k, opts in blocks:
            combos = [c + list(sel) for c in combos for sel in itertools.combinations(opts, k)]
        elencos.extend(c for c in combos if c)
    # remover duplicados mantendo ordem
    out, seen = [], set()
    for e in elencos:
        key = tuple(sorted((a, b) for a, b in e))
        if key not in seen:
            seen.add(key); out.append(e)
    return out


def parse_stats(s):
    m = re.search(r"Dados Estat.*?</h2>(.*?)</table>", s, re.S)
    if not m:
        return {}
    rows = {}
    anos = re.findall(r"<th colspan=\"2\" class=\"th1\">(\d{4})</th>", m.group(1))
    for tr in re.findall(r"<tr>(.*?)</tr>", m.group(1), re.S):
        th = re.search(r"<th[^>]*>(.*?)</th>", tr, re.S)
        tds = re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)
        if not th or len(tds) != 2 * len(anos):
            continue
        vals = []
        for v in tds:
            v = clean(v).replace(",", ".")
            try:
                vals.append(float(v))
            except ValueError:
                vals.append(None)
        rows[clean(th.group(1))] = vals
    res = {}
    for i, ano in enumerate(anos):
        def pair(label):
            v = rows.get(label)
            return [v[2 * i], v[2 * i + 1]] if v else [None, None]
        res[ano] = {
            "u": pair("Nota de Candidatura do Último Colocado pelo Contingente Geral"),
            "v": pair("Vagas"),
            "c": pair("Candidatos"),
            "col": pair("Colocados"),
            "m": pair("Nota de Candidatura"),
        }
    return res


def parse_page(b):
    s = dec(b)
    nome = re.search(r'<div class="cab1">(.*?)</div>', s, re.S)
    inst = re.search(r'<div class="cab2">(.*?)</div>', s, re.S)
    car = lines(section(s, "Características do par Instituição/Curso") or "")
    info = {}
    for x in car:
        if ":" in x:
            k, v = x.split(":", 1)
            info[k.strip()] = v.strip()
    provas = section(s, "Provas de Ingresso")
    mins = " ".join(lines(section(s, "Classificações Mínimas") or ""))
    form = " ".join(lines(section(s, "Fórmula de Cálculo") or ""))
    num = lambda pat, t: (float(m.group(1).replace(",", ".")) if (m := re.search(pat, t)) else None)
    pre = section(s, "Pré-Requisitos")
    reg = section(s, "Preferência Regional")
    obs = section(s, "Observações")
    codigo = info.get("Código", "")
    ic, cc = (codigo.split("/") + [""])[:2]
    return {
        "ic": ic, "cc": cc,
        "n": clean(nome.group(1)) if nome else "",
        "i": clean(inst.group(1)) if inst else "",
        "grau": info.get("Grau", ""),
        "area": info.get("Área CNAEF", ""),
        "tipo": info.get("Tipo de Ensino", ""),
        "concurso": info.get("Concurso", ""),
        "vagas": num(r"(\d+)", info.get("Vagas para 2026-2027", "") or next((v for k, v in info.items() if k.startswith("Vagas")), "")),
        "elencos": parse_provas(provas) if provas else None,
        "mp": num(r"Provas de ingresso:\s*([\d,.]+)", mins),
        "mn": num(r"Nota de candidatura:\s*([\d,.]+)", mins),
        "ps": num(r"Média do secundário:\s*([\d,.]+)\s*%", form),
        "pp": num(r"Provas de ingresso:\s*([\d,.]+)\s*%", form),
        "pr": num(r"Pré-?[Rr]equisitos?:\s*([\d,.]+)\s*%", form),
        "prereq": " ".join(lines(pre)) if pre else None,
        "regional": " ".join(lines(reg)) if reg else None,
        "obs": " ".join(lines(obs)) if obs else None,
        "stats": parse_stats(s),
    }


def distritos(cache):
    out = {}
    for d in range(1, 23):
        b = cached(cache, f"dist/{d:02d}.html", BASE + f"inddist.asp?dist={d:02d}")
        if not b:
            continue
        s = dec(b)
        s = s[s.find("Distrito / Institui"):]
        toks = [t.strip() for t in html.unescape(re.sub(r"<[^>]+>", "|", s)).split("|") if t.strip()]
        if "R. A. Madeira" not in toks:
            continue
        i = toks.index("R. A. Madeira")
        for t in toks[i + 2:]:
            if re.fullmatch(r"\d{4}", t):
                out[t] = toks[i + 1]
    return out


def _num(v):
    if isinstance(v, (int, float)):
        return float(v)
    v = str(v).replace("\xa0", "").replace(",", ".").strip()
    try:
        return float(v)
    except ValueError:
        return None


def ler_xls(b):
    """Ficheiro cna{AA}_{F}f_resultados.xls -> {"ic-cc": {v, c, u, s}}. Colunas lidas pelo cabeçalho."""
    import xlrd
    sh = xlrd.open_workbook(file_contents=b).sheet_by_index(0)
    col = None
    out = {}
    for r in range(sh.nrows):
        row = [str(x).strip() if isinstance(x, str) else x for x in sh.row_values(r)]
        if col is None:
            if any(isinstance(x, str) and x.startswith("Código Instit") for x in row):
                low = [x.lower() if isinstance(x, str) else "" for x in row]
                achar = lambda f: next((i for i, x in enumerate(low) if f(x)), None)
                col = {
                    "ic": achar(lambda x: x.startswith("código instit")),
                    "cc": achar(lambda x: x.startswith("código curso")),
                    "v": achar(lambda x: x.startswith("vagas")),
                    "c": achar(lambda x: x == "colocados"),
                    "u": achar(lambda x: x.startswith("nota do últ")),
                    "s": achar(lambda x: x.startswith("sobras") or "sobrantes" in x),
                }
                if None in (col["ic"], col["cc"], col["u"]):
                    return {}
            continue
        ic, cc = str(row[col["ic"]]), str(row[col["cc"]])
        if not re.fullmatch(r"\d{4}", ic) or not cc:
            continue
        out[f"{ic}-{cc}"] = {k: (_num(row[col[k]]) if col[k] is not None else None) for k in ("v", "c", "u", "s")}
    return out


def ler_universidade_pt(b):
    """Tabelas de universidade.pt/colocacoes/{ano}/{f}a-fase/ -> {"ic-cc": {v, c, u, s}}."""
    s = b.decode("utf-8", errors="replace")
    out = {}
    for row in re.findall(r'<tr class="tabular-nums.*?</tr>', s, re.S):
        m = re.search(r'href="/cursos/[^"]*-([A-Za-z0-9]{4})-(\d{1,4})/"', row)
        tds = [clean(t) for t in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
        if not m or len(tds) < 4:
            continue
        v, c, u, so = (_num(x) for x in tds[:4])
        out[f"{m.group(2).zfill(4)}-{m.group(1).upper()}"] = {"v": v, "c": c, "u": u, "s": so}
    return out


def resultados(cache, ano):
    """Resultados das 3 fases: ({1: {...}, 2: {...}, 3: {...}}, {fase: fonte}). Sempre descarregados de novo."""
    aa = str(ano)[2:]
    fases, fontes = {}, {}
    for f in (1, 2, 3):
        oficial = f"https://www.dges.gov.pt/coloc/{ano}/cna{aa}_{f}f_resultados.xls"
        tentativas = [
            ("DGES", oficial, ler_xls),
            ("DGES (Internet Archive)", f"https://web.archive.org/web/{ano}1231id_/{oficial}", ler_xls),
            ("universidade.pt", f"https://universidade.pt/colocacoes/{ano}/{f}a-fase/", ler_universidade_pt),
        ]
        for fonte, url, ler in tentativas:
            b = get(url, tries=2)
            if not b:
                continue
            e_xls = b.startswith(b"\xd0\xcf")
            if (ler is ler_xls) != e_xls:
                continue
            d = ler(b)
            if sum(1 for r in d.values() if r["u"] is not None) < 50:
                continue  # fase ainda sem resultados
            os.makedirs(os.path.join(cache, "resultados"), exist_ok=True)
            open(os.path.join(cache, "resultados", f"{ano}_{f}f" + (".xls" if e_xls else ".html")), "wb").write(b)
            fases[f], fontes[f] = d, fonte
            print(f"{f}.ª fase de {ano}: {len(d)} cursos ({fonte})", file=sys.stderr)
            break
        else:
            print(f"aviso: sem resultados da {f}.ª fase de {ano}", file=sys.stderr)
    return fases, fontes


def juntar_resultados(curso, fases, ano):
    """Acrescenta ao curso a nota do último colocado de cada fase e as vagas/sobras do ano."""
    pid = curso["id"]
    if not any(pid in d for d in fases.values()):
        return
    ult = list(curso["u"].get(str(ano)) or [])
    ult += [None] * (3 - len(ult))
    antes = curso.get("rf") or [None, None, None]
    rf = []
    for f in (1, 2, 3):
        if f not in fases:  # fase sem dados desta vez: mantém o que já havia
            rf.append(antes[f - 1])
            continue
        r = fases[f].get(pid)
        ult[f - 1] = r["u"] if r else None
        rf.append({"v": r["v"], "c": r["c"], "s": r["s"]} if r else None)
    curso["u"][str(ano)] = ult
    curso["rf"] = rf


GRAU = {"Licenciatura - 1º ciclo": "L", "Mestrado Integrado": "MI"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ano", type=int, default=2026)
    ap.add_argument("--cache", default=".cache/dges")
    ap.add_argument("--out", default="public/data/cursos.json")
    ap.add_argument("--so-resultados", action="store_true",
                    help="não volta a ler o guia: só atualiza os resultados das fases no ficheiro existente")
    a = ap.parse_args()

    if a.so_resultados:
        dados = json.load(open(a.out, encoding="utf-8"))
        fases, fontes = resultados(a.cache, a.ano)
        anteriores = (dados.get("resultados") or {})
        if anteriores.get("ano") == a.ano:
            fontes = {**{int(k): v for k, v in anteriores.get("fontes", {}).items()}, **fontes}
        for c in dados["cursos"]:
            juntar_resultados(c, fases, a.ano)
        gravar(a, dados["cursos"], fontes)
        return

    pares = set()
    for L in LETRAS:
        b = cached(a.cache, f"ind/{L}.html", BASE + f"indcurso.asp?letra={L}", tries=2)
        if b:
            for m in re.finditer(r"detcursopi\.asp\?codc=([A-Z0-9]+)&amp;code=(\d+)", dec(b)):
                pares.add((m.group(2), m.group(1)))
    print(len(pares), "pares instituição/curso", file=sys.stderr)

    def job(p):
        ic, cc = p
        return p, cached(a.cache, f"pages/{ic}_{cc}.html", BASE + f"detcursopi.asp?codc={cc}&code={ic}")

    with ThreadPoolExecutor(3) as ex:
        pages = list(ex.map(job, sorted(pares)))

    dist = distritos(a.cache)
    fases, fontes = resultados(a.cache, a.ano)
    cursos = []
    for (ic, cc), b in pages:
        if not b:
            print("falhou", ic, cc, file=sys.stderr); continue
        p = parse_page(b)
        ic, cc = p["ic"] or ic, p["cc"] or cc
        pid = f"{ic}-{cc}"
        ps, pp = p["ps"], p["pp"]
        elencos = None
        if p["elencos"] and pp:
            elencos = []
            for e in p["elencos"]:
                sem = [x for x in e if x[1] is None]
                if len(sem) == len(e):
                    # sem pesos publicados: as provas dividem o peso por igual (a app calcula pp/n)
                    elencos.append([[c, None] for c, _ in e])
                    continue
                resto = pp - sum(x[1] for x in e if x[1] is not None)
                elencos.append([[c, w if w is not None else round(resto / len(sem), 4)] for c, w in e])
        ult = {ano: v["u"] for ano, v in p["stats"].items()}
        grau = p["grau"]
        curso = {
            "id": pid, "ic": ic, "cc": cc, "n": p["n"], "i": p["i"],
            "g": "MI" if "Mestrado" in grau else ("P" if "Prep" in grau else "L"),
            "t": "P" if "Politécnico" in p["tipo"] else "U",
            "pub": "Público" in p["tipo"],
            "cn": p["concurso"][:1] or None,  # N = nacional, I = institucional, L = local
            "d": dist.get(ic),
            "a": p["area"],
            "v": int(p["vagas"]) if p["vagas"] is not None else None,
            "e": elencos, "ps": ps, "pp": pp, "pr": p["pr"],
            "mp": p["mp"], "mn": p["mn"],
            "pq": p["prereq"], "rg": p["regional"], "ob": p["obs"],
            "u": ult,
            "rf": None,
        }
        juntar_resultados(curso, fases, a.ano)
        cursos.append(curso)
    gravar(a, cursos, fontes)


def gravar(a, cursos, fontes):
    for c in cursos:
        c.pop("r1", None)  # formato antigo (só 1.ª fase)
        c.setdefault("rf", None)
    cursos.sort(key=lambda c: (c["n"], c["i"]))
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    resultados_info = {"ano": a.ano, "fases": sorted(fontes), "fontes": {str(f): x for f, x in sorted(fontes.items())}}
    json.dump({"ano": a.ano, "gerado": time.strftime("%Y-%m-%d"), "resultados": resultados_info, "cursos": cursos},
              open(a.out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    sem = sum(1 for c in cursos if not c["e"])
    print(f"{len(cursos)} cursos gravados em {a.out} ({sem} sem provas publicadas)", file=sys.stderr)


if __name__ == "__main__":
    main()
