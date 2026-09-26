"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { avaliarCurso, valido, type CursoAvaliado } from "@/lib/calculo";
import { plano } from "@/lib/curriculo";
import { normalizar, useCursos } from "@/lib/dados";
import { useAluno } from "@/lib/estado";
import { EXAMES, ORDEM_EXAMES, PROVAS, type NotasExames } from "@/lib/exames";
import { inteiro } from "@/lib/formato";
import { CampoNumero, Card, CardHeader, Etiqueta, Segmentado, cx } from "./ui";

export function EditorExames({ compacto = false }: { compacto?: boolean }) {
  const { estado, definirExame } = useAluno();
  const doPlano = useMemo(
    () => new Set(plano({ curso: estado.curso, ...estado.escolhas }).map((l) => l.exame).filter(Boolean) as string[]),
    [estado.curso, estado.escolhas],
  );
  const [todos, setTodos] = useState(false);
  const lista = ORDEM_EXAMES.filter((c) => todos || doPlano.has(c) || c === "550" || valido(estado.exames[c]));
  return (
    <div className="grid gap-3">
      <div className={cx("grid gap-x-4 gap-y-3", compacto ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4")}>
        {lista.map((c) => (
          <label key={c} className="grid gap-1">
            <span className="flex items-center justify-between gap-2 text-sm">
              <span className="truncate">{EXAMES[c].nome}</span>
              <span className="font-mono text-xs text-muted-foreground">{c}</span>
            </span>
            <CampoNumero
              rotulo={`${EXAMES[c].nome} (0–200 pontos)`}
              value={estado.exames[c] ?? null}
              onChange={(v) => definirExame(c, v)}
              max={200}
              placeholder="pontos"
              className="text-left"
              destaque={valido(estado.exames[c])}
            />
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setTodos(!todos)}
        className="justify-self-start text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
      >
        {todos ? "Mostrar só os exames do meu curso" : "Mostrar todos os exames nacionais"}
      </button>
    </div>
  );
}

/** Com média: cumpre provas e mínimos. Sem média: pelo menos tem as provas com nota mínima. */
export function podeConcorrer(a: CursoAvaliado, comMedia: boolean) {
  if (comMedia) return a.estado === "ok";
  return a.elencos.some((e) => e.completo && e.abaixoMin.length === 0);
}

export function Planeador() {
  const { dados } = useCursos();
  const { estado, S, alternarFavorito } = useAluno();
  const [alvo, setAlvo] = useState<"todos" | "favoritos">(estado.favoritos.length ? "favoritos" : "todos");
  const [filtro, setFiltro] = useState("");
  const [hipotese, setHipotese] = useState<number | null>(150);
  const h = hipotese ?? 150;

  const universo = useMemo(() => {
    if (!dados) return [];
    const f = normalizar(filtro.trim());
    return dados.cursos.filter(
      (c) =>
        c.e &&
        (alvo === "todos" || estado.favoritos.includes(c.id)) &&
        (!f || normalizar(`${c.n} ${c.i} ${c.a}`).includes(f)),
    );
  }, [dados, alvo, filtro, estado.favoritos]);

  const analise = useMemo(() => {
    const comMedia = S !== null;
    const base = universo.map((c) => avaliarCurso(c, S, estado.exames));
    const nBase = base.filter((a) => podeConcorrer(a, comMedia)).length;
    const entraBase = base.filter((a) => a.posicao === "entra").length;
    const candidatos = ORDEM_EXAMES.filter((c) => !valido(estado.exames[c]));
    const ganhos = candidatos
      .map((codigo) => {
        const ex: NotasExames = { ...estado.exames, [codigo]: h };
        let n = 0;
        let entra = 0;
        for (const c of universo) {
          const a = avaliarCurso(c, S, ex);
          if (podeConcorrer(a, comMedia)) n++;
          if (a.posicao === "entra") entra++;
        }
        return { codigo, mais: n - nBase, maisEntra: entra - entraBase };
      })
      .filter((g) => g.mais > 0 || g.maisEntra > 0)
      .sort((a, b) => b.mais - a.mais || b.maisEntra - a.maisEntra)
      .slice(0, 8);

    // provas pedidas pelos cursos do universo
    const freq = new Map<string, { obrig: number; opc: number }>();
    for (const c of universo) {
      const todas = new Set(c.e!.flat().map(([p]) => p));
      for (const p of todas) {
        const obrig = c.e!.every((el) => el.some(([q]) => q === p));
        const v = freq.get(p) ?? { obrig: 0, opc: 0 };
        if (obrig) v.obrig++;
        else v.opc++;
        freq.set(p, v);
      }
    }
    const provas = [...freq.entries()]
      .map(([p, v]) => ({ p, ...v }))
      .sort((a, b) => b.obrig - a.obrig || b.opc - a.opc)
      .slice(0, 10);
    return { nBase, entraBase, ganhos, provas, comMedia, base };
  }, [universo, S, estado.exames, h]);

  if (!dados) return <Card className="px-5 py-10 text-center text-sm text-muted-foreground">A carregar cursos…</Card>;

  const max = Math.max(1, ...analise.ganhos.map((g) => g.mais));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <Card>
        <CardHeader
          titulo="Que exame te abre mais portas?"
          descricao="Simula um exame que ainda não fizeste e vê a quantos cursos passas a poder concorrer."
        />
        <div className="grid gap-4 px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-[14rem_minmax(0,1fr)_8rem]">
            <Segmentado
              rotulo="Cursos a considerar"
              valor={alvo}
              onChange={setAlvo}
              opcoes={[
                { valor: "todos", texto: "Todos" },
                { valor: "favoritos", texto: `Favoritos (${estado.favoritos.length})` },
              ]}
            />
            <input
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder="Filtrar por área: economia, engenharia, direito…"
              aria-label="Filtrar cursos"
              className="h-9 rounded-md border border-border bg-input px-3 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25"
            />
            <label className="flex items-center gap-2 text-sm">
              <span className="shrink-0 text-muted-foreground">com</span>
              <CampoNumero rotulo="Pontos no exame simulado" value={hipotese} onChange={setHipotese} max={200} />
            </label>
          </div>

          <p className="text-sm text-muted-foreground">
            {inteiro(universo.length)} cursos · hoje podes concorrer a{" "}
            <strong className="font-normal text-foreground">{inteiro(analise.nBase)}</strong>
            {analise.comMedia && (
              <>
                {" "}e estás acima do último colocado em <strong className="font-normal text-foreground">{inteiro(analise.entraBase)}</strong>
              </>
            )}
            .{!analise.comMedia && " Calcula a média para veres onde entras."}
          </p>

          {alvo === "favoritos" && estado.favoritos.length === 0 ? (
            <p className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">
              Ainda não tens favoritos. Marca cursos com ☆ na página{" "}
              <Link href="/cursos" className="underline underline-offset-2">Cursos</Link>.
            </p>
          ) : analise.ganhos.length === 0 ? (
            <p className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">
              Nenhum exame adicional (com {h} pontos) aumenta os cursos a que podes concorrer neste conjunto.
            </p>
          ) : (
            <ul className="grid gap-2.5">
              {analise.ganhos.map((g) => (
                <li key={g.codigo} className="grid grid-cols-[9.5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm sm:grid-cols-[14rem_minmax(0,1fr)_auto]">
                  <span className="truncate">{EXAMES[g.codigo].nome}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${(g.mais / max) * 100}%` }} />
                  </span>
                  <span className="font-mono text-xs tabular text-muted-foreground">
                    +{inteiro(g.mais)}
                    {analise.comMedia && g.maisEntra > 0 && <span className="text-ok"> ({inteiro(g.maisEntra)} entras)</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          titulo="Provas mais pedidas"
          descricao={alvo === "favoritos" ? "Nos teus cursos favoritos." : filtro ? `Nos cursos que correspondem a “${filtro}”.` : "Em todos os cursos."}
        />
        <div className="px-5 py-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-2 font-normal">Prova de ingresso</th>
                <th className="py-2 text-right font-normal">Obrigatória</th>
                <th className="py-2 text-right font-normal">Alternativa</th>
                <th className="py-2 text-right font-normal">Tens?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {analise.provas.map(({ p, obrig, opc }) => {
                const tem = PROVAS[p]?.exames.some((e) => valido(estado.exames[e]));
                return (
                  <tr key={p}>
                    <td className="py-2">
                      <span className="mr-2 font-mono text-xs text-muted-foreground">{p}</span>
                      {PROVAS[p]?.nome ?? p}
                    </td>
                    <td className="py-2 text-right font-mono tabular">{inteiro(obrig)}</td>
                    <td className="py-2 text-right font-mono tabular">{inteiro(opc)}</td>
                    <td className="py-2 text-right">{tem ? <Etiqueta tom="ok">sim</Etiqueta> : <span className="text-muted-foreground">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="py-2 text-xs text-muted-foreground">
            “Obrigatória”: aparece em todos os conjuntos de provas do curso. “Alternativa”: é uma das opções possíveis.
          </p>
        </div>
      </Card>

      {alvo === "favoritos" && analise.base.length > 0 && (
        <Card>
          <CardHeader titulo="Os teus favoritos" descricao="A melhor combinação de provas em cada curso." />
          <ul className="divide-y divide-border">
            {analise.base.map((a) => (
              <li key={a.curso.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate">{a.curso.n}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.curso.i}</p>
                </div>
                <div className="flex items-center gap-2">
                  {a.melhor ? (
                    <span className="text-xs text-muted-foreground">
                      {a.melhor.provas.map((p) => PROVAS[p.prova]?.nome).join(" + ")}
                      {a.melhor.nc !== null && <span className="ml-2 font-mono text-sm text-foreground">{a.melhor.nc.toFixed(1).replace(".", ",")}</span>}
                    </span>
                  ) : (
                    <Etiqueta>Falta {a.faltamMin.map((p) => PROVAS[p]?.nome).join(" + ")}</Etiqueta>
                  )}
                  <button
                    type="button"
                    className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
                    onClick={() => alternarFavorito(a.curso.id)}
                  >
                    remover
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
