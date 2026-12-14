"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import {
  avaliarCurso,
  pontosNecessarios,
  valido,
  type CursoAvaliado,
  type CursoDGES,
  type ElencoAvaliado,
} from "@/lib/calculo";
import { normalizar, useCursos } from "@/lib/dados";
import { lerMediaManual, useAluno } from "@/lib/estado";
import { EXAMES, PROVAS } from "@/lib/exames";
import { inteiro, pct, sinal, um } from "@/lib/formato";
import { EditorExames, podeConcorrer } from "./exames";
import { Card, CardHeader, Etiqueta, Icone, Interruptor, Selecao, cx } from "./ui";

type Ordem = "relevancia" | "margem" | "ultimo" | "nome";

const ORDEM_POS: Record<string, number> = { entra: 0, perto: 1, "sem-dados": 2, abaixo: 3 };

function rank(a: CursoAvaliado) {
  if (a.estado === "ok") return ORDEM_POS[a.posicao ?? "sem-dados"];
  if (a.estado === "minimo") return 4;
  if (a.estado === "faltam") return 5;
  return 6;
}

export function ResumoAluno() {
  const { S, estado, atualizar, resultado } = useAluno();
  const [editar, setEditar] = useState(false);
  const [rapida, setRapida] = useState("");
  const exames = Object.entries(estado.exames).filter(([, v]) => valido(v));
  const semNotas = resultado.den === 0;
  return (
    <Card>
      <div className="grid gap-4 px-5 py-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-8">
        <div>
          <p className="text-xs text-muted-foreground">Média para a candidatura</p>
          {S !== null ? (
            <p className="mt-0.5 flex items-baseline gap-2">
              <span className="font-serif text-3xl tabular">{inteiro(S)}</span>
              <span className="text-xs text-muted-foreground">pontos ({um(S / 10)})</span>
            </p>
          ) : (
            <form
              className="mt-1 flex items-center gap-2"
              onSubmit={(ev) => {
                ev.preventDefault();
                const v = lerMediaManual(rapida);
                if (v !== null) atualizar((e) => ({ ...e, usarManual: true, mediaManual: String(v) }));
              }}
            >
              <input
                value={rapida}
                onChange={(e) => setRapida(e.target.value.replace(/[^0-9.,]/g, "").slice(0, 5))}
                inputMode="decimal"
                placeholder="ex.: 17,4"
                aria-label="Média do secundário (0 a 20)"
                className="h-9 w-24 rounded-md border border-border bg-input px-2 text-center font-mono text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
              <button type="submit" className="h-9 rounded-md bg-primary px-3 text-sm text-primary-foreground">OK</button>
              <span className="text-xs text-muted-foreground">
                ou <Link href="/" className="underline underline-offset-2">calcula-a</Link>
              </span>
            </form>
          )}
          {S !== null && (
            <Link href="/" className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
              {estado.usarManual || semNotas ? "alterar" : "rever notas"}
            </Link>
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">Exames nacionais</p>
            <button
              type="button"
              onClick={() => setEditar(!editar)}
              className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              {editar ? "fechar" : exames.length ? "editar" : "adicionar"}
            </button>
          </div>
          {exames.length ? (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {exames.map(([c, v]) => (
                <span key={c} className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-sm">
                  {EXAMES[c]?.curto ?? c}
                  <span className="font-mono tabular text-muted-foreground">{v}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">Ainda não adicionaste exames — sem eles não dá para saber onde podes entrar.</p>
          )}
        </div>
      </div>
      {editar && (
        <div className="border-t border-border px-5 py-4">
          <EditorExames compacto />
        </div>
      )}
    </Card>
  );
}

function Posicao({ a }: { a: CursoAvaliado }) {
  if (a.estado === "info") return <Etiqueta>Consultar instituição</Etiqueta>;
  if (a.estado === "faltam")
    return <Etiqueta className="max-w-44 truncate">Falta {a.faltamMin.map((p) => PROVAS[p]?.nome ?? p).join(" + ")}</Etiqueta>;
  if (a.estado === "minimo") {
    const el = a.melhor;
    if (el && el.abaixoMin.length) return <Etiqueta tom="erro">Exame abaixo do mínimo</Etiqueta>;
    if (el && el.nc === null) return <Etiqueta>Falta a média</Etiqueta>;
    return <Etiqueta tom="erro">Abaixo da nota mínima</Etiqueta>;
  }
  if (a.sobraram) return <Etiqueta tom="ok">Entravas · sobraram vagas</Etiqueta>;
  if (a.posicao === "entra") return <Etiqueta tom="ok">Entravas {a.margem !== null && sinal(a.margem)}</Etiqueta>;
  if (a.posicao === "perto") return <Etiqueta tom="aviso">Por pouco {a.margem !== null && sinal(a.margem)}</Etiqueta>;
  if (a.posicao === "abaixo") return <Etiqueta tom="erro">Abaixo {a.margem !== null && sinal(a.margem)}</Etiqueta>;
  return <Etiqueta>Sem histórico</Etiqueta>;
}

const nomeProva = (p: string) => PROVAS[p]?.nome ?? p;

function ElencoTexto({ el }: { el: ElencoAvaliado }) {
  return (
    <span>
      {el.provas.map((p, i) => (
        <span key={p.prova}>
          {i > 0 && <span className="text-muted-foreground"> + </span>}
          {nomeProva(p.prova)} <span className="font-mono text-xs text-muted-foreground">{pct(Math.round(p.peso * 10) / 10)}</span>
        </span>
      ))}
    </span>
  );
}

function linkDGES(c: CursoDGES) {
  return `https://www.dges.gov.pt/guias/detcursopi.asp?codc=${c.cc}&code=${c.ic}`;
}

function Detalhe({ a }: { a: CursoAvaliado }) {
  const { S } = useAluno();
  const c = a.curso;
  const anos = Object.keys(c.u).sort();
  const anoRes = anos[anos.length - 1];
  // 1.ª e 2.ª fase sempre; 3.ª fase só se houver notas
  const fases = [0, 1, 2].filter((f) => f < 2 || anos.some((y) => valido(c.u[y]?.[f])));
  const alvo = a.ultimo && !a.sobraram ? a.ultimo.nota : null;
  const el = a.melhor;

  const precisa =
    el && el.completo && S !== null && alvo !== null && el.nc !== null && el.nc < alvo
      ? el.provas.map((p, i) => ({ p, pts: pontosNecessarios(c, el, i, S, alvo) }))
      : null;

  return (
    <div className="grid gap-5 border-t border-border bg-sidebar/60 px-5 py-4 text-sm dark:bg-sidebar/40">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
        <div>
          <dt className="text-xs text-muted-foreground">Fórmula</dt>
          <dd>
            Média {pct(c.ps ?? 0)} · Provas {pct(c.pp ?? 0)}
            {c.pr ? ` · Pré-req. ${pct(c.pr)}` : ""}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Mínimos</dt>
          <dd>
            Provas {c.mp ?? "—"} · Candidatura {c.mn ?? "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Vagas 2026</dt>
          <dd>{c.v ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Concurso</dt>
          <dd>{c.cn === "N" ? "Nacional" : c.cn === "I" ? "Institucional (privado)" : c.cn === "L" ? "Local" : "Próprio"}</dd>
        </div>
      </dl>

      {a.elencos.length > 0 && (
        <div>
          <p className="mb-2 text-xs text-muted-foreground">Provas de ingresso — basta um destes conjuntos</p>
          <ul className="grid gap-1.5">
            {a.elencos.map((e, i) => (
              <li
                key={i}
                className={cx(
                  "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md border px-3 py-2",
                  e === a.melhor ? "border-primary/50 bg-card" : "border-border bg-card/60",
                )}
              >
                <ElencoTexto el={e} />
                <span className="flex items-center gap-2 text-xs">
                  {e.faltam.length ? (
                    <span className="text-muted-foreground">falta {e.faltam.map(nomeProva).join(" + ")}</span>
                  ) : e.abaixoMin.length ? (
                    <span className="text-destructive">{e.abaixoMin.map(nomeProva).join(", ")} abaixo de {c.mp}</span>
                  ) : e.nc !== null ? (
                    <>
                      {e === a.melhor && <Etiqueta tom="primario">melhor</Etiqueta>}
                      <span className="font-mono text-sm tabular">{um(e.nc)}</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">falta a média</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {precisa && (
        <div className="rounded-md bg-warn/10 px-3 py-2.5">
          <p className="text-xs text-muted-foreground">Para chegares ao último colocado ({um(alvo!)}) mantendo o resto, precisavas de:</p>
          <p className="mt-1">
            {precisa
              .map(({ p, pts }) =>
                pts === null || pts > 200
                  ? `${nomeProva(p.prova)}: impossível só com este exame`
                  : `${nomeProva(p.prova)}: ${Math.max(pts, c.mp ?? 95)} pontos (tens ${p.pontos})`,
              )
              .join(" · ")}
          </p>
        </div>
      )}

      {anos.length > 0 && (
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="overflow-x-auto">
            <p className="mb-2 text-xs text-muted-foreground">Nota do último colocado (contingente geral)</p>
            <table className="w-full min-w-xs text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th className="py-1 text-left font-normal">Fase</th>
                  {anos.map((y) => (
                    <th key={y} className="py-1 text-right font-normal">{y}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono tabular">
                {fases.map((f) => (
                  <tr key={f} className="border-t border-border">
                    <td className="py-1.5 font-sans text-muted-foreground">{f + 1}.ª</td>
                    {anos.map((y) => {
                      const v = c.u[y]?.[f];
                      return (
                        <td key={y} className="py-1.5 text-right">
                          {valido(v) ? um(v) : <span className="text-muted-foreground/60">—</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {c.rf && (
            <div className="overflow-x-auto">
              <p className="mb-2 text-xs text-muted-foreground">Vagas no concurso de {anoRes}</p>
              <table className="w-full text-sm sm:w-auto">
                <thead>
                  <tr className="text-xs text-muted-foreground">
                    <th className="py-1 pr-4 text-left font-normal">Fase</th>
                    <th className="py-1 pl-4 text-right font-normal">Vagas</th>
                    <th className="py-1 pl-4 text-right font-normal">Sobraram</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular">
                  {c.rf.map((r, f) => (
                    <tr key={f} className="border-t border-border">
                      <td className="py-1.5 pr-4 font-sans text-muted-foreground">{f + 1}.ª</td>
                      {r && valido(r.v) ? (
                        <>
                          <td className="py-1.5 pl-4 text-right">{r.v}</td>
                          <td className="py-1.5 pl-4 text-right">{valido(r.s) ? r.s : "—"}</td>
                        </>
                      ) : (
                        <td colSpan={2} className="py-1.5 pl-4 text-right font-sans text-xs text-muted-foreground">
                          {r ? "não abriu" : "—"}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {a.sobraram && valido(c.rf?.[0]?.s) && (
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Na 1.ª fase de {anoRes} sobraram {c.rf![0]!.s} vagas: entrou quem cumpria os mínimos.
            </p>
          )}
        </div>
      )}

      {(c.pq || c.rg || c.ob || a.estado === "info") && (
        <div className="grid gap-1.5 text-xs text-muted-foreground">
          {a.estado === "info" && <p>As condições de acesso são publicadas pela própria instituição.</p>}
          {c.pq && <p><span className="text-foreground">Pré-requisitos:</span> {c.pq.replace(/^Tipo:\s*/, "")}</p>}
          {c.rg && <p><span className="text-foreground">Preferência regional:</span> {c.rg}</p>}
          {c.ob && <p><span className="text-foreground">Observações:</span> {c.ob}</p>}
        </div>
      )}

      <a
        href={linkDGES(c)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 justify-self-start text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
      >
        Ficha oficial na DGES <Icone.Externo className="size-3.5" />
      </a>
    </div>
  );
}

function LinhaCurso({ a, aberto, alternar }: { a: CursoAvaliado; aberto: boolean; alternar: () => void }) {
  const { estado, alternarFavorito } = useAluno();
  const c = a.curso;
  const fav = estado.favoritos.includes(c.id);
  const nc = a.melhor?.nc ?? null;
  return (
    <li className={cx("bg-card", aberto && "shadow-sm")}>
      <div className="flex items-start gap-2 px-3 py-3 sm:px-4">
        <button
          type="button"
          onClick={() => alternarFavorito(c.id)}
          aria-label={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
          aria-pressed={fav}
          className={cx("mt-0.5 grid size-7 shrink-0 place-items-center rounded-md hover:bg-muted", fav ? "text-warn" : "text-muted-foreground/60")}
        >
          <Icone.Estrela cheia={fav} />
        </button>
        <button type="button" onClick={alternar} aria-expanded={aberto} className="grid min-w-0 flex-1 gap-1 text-left sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4">
          <span className="min-w-0">
            <span className="block truncate">{c.n}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {c.i}
              {c.d && ` · ${c.d}`}
              {!c.pub && " · Privado"}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:justify-end">
            <span className="text-xs text-muted-foreground">
              {a.ultimo ? (
                <>
                  últ. {a.ultimo.ano} <span className="font-mono tabular">{um(a.ultimo.nota)}</span>
                </>
              ) : (
                "sem histórico"
              )}
            </span>
            {nc !== null && <span className="font-mono tabular">{um(nc)}</span>}
            <Posicao a={a} />
          </span>
        </button>
        <Icone.Chevron className={cx("mt-1.5 hidden text-muted-foreground transition-transform sm:block", aberto && "rotate-180")} />
      </div>
      {aberto && <Detalhe a={a} />}
    </li>
  );
}

export function ListaCursos() {
  const { dados, erro } = useCursos();
  const { S, estado } = useAluno();
  const [q, setQ] = useState("");
  const pesquisa = useDeferredValue(q);
  const [distrito, setDistrito] = useState("");
  const [tipo, setTipo] = useState<"" | "U" | "P">("");
  const [ensino, setEnsino] = useState<"" | "pub" | "priv">("");
  const [soPosso, setSoPosso] = useState(false);
  const [soFav, setSoFav] = useState(false);
  const [ordem, setOrdem] = useState<Ordem>("relevancia");
  const [limite, setLimite] = useState(40);
  const [aberto, setAberto] = useState<string | null>(null);

  const avaliados = useMemo(
    () => (dados ? dados.cursos.map((c) => avaliarCurso(c, S, estado.exames)) : []),
    [dados, S, estado.exames],
  );

  const distritos = useMemo(() => Array.from(new Set(avaliados.map((a) => a.curso.d).filter(Boolean) as string[])).sort(), [avaliados]);

  const filtrados = useMemo(() => {
    const termos = normalizar(pesquisa).split(/\s+/).filter(Boolean);
    const comMedia = S !== null;
    const r = avaliados.filter((a) => {
      const c = a.curso;
      if (distrito && c.d !== distrito) return false;
      if (tipo && c.t !== tipo) return false;
      if (ensino === "pub" && !c.pub) return false;
      if (ensino === "priv" && c.pub) return false;
      if (soFav && !estado.favoritos.includes(c.id)) return false;
      if (soPosso && !podeConcorrer(a, comMedia)) return false;
      if (termos.length) {
        const t = normalizar(`${c.n} ${c.i} ${c.a} ${c.d ?? ""}`);
        if (!termos.every((x) => t.includes(x))) return false;
      }
      return true;
    });
    const ult = (a: CursoAvaliado) => a.ultimo?.nota ?? -1;
    r.sort((a, b) => {
      if (ordem === "nome") return a.curso.n.localeCompare(b.curso.n, "pt") || a.curso.i.localeCompare(b.curso.i, "pt");
      if (ordem === "ultimo") return ult(b) - ult(a);
      if (ordem === "margem") return (b.margem ?? -999) - (a.margem ?? -999) || rank(a) - rank(b);
      return rank(a) - rank(b) || ult(b) - ult(a) || a.curso.n.localeCompare(b.curso.n, "pt");
    });
    return r;
  }, [avaliados, pesquisa, distrito, tipo, ensino, soPosso, soFav, ordem, S, estado.favoritos]);

  const contagem = useMemo(() => {
    let entra = 0, perto = 0, podes = 0;
    for (const a of avaliados) {
      if (podeConcorrer(a, S !== null)) podes++;
      if (a.posicao === "entra") entra++;
      if (a.posicao === "perto") perto++;
    }
    return { entra, perto, podes };
  }, [avaliados, S]);

  if (erro) return <Card className="px-5 py-10 text-center text-sm text-destructive">{erro}</Card>;
  if (!dados) return <Card className="px-5 py-10 text-center text-sm text-muted-foreground">A carregar {""}cursos…</Card>;

  const temExames = Object.keys(estado.exames).length > 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {temExames && S !== null && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { n: contagem.podes, t: "podes concorrer" },
            { n: contagem.entra, t: "acima do último colocado" },
            { n: contagem.perto, t: "por pouco (até 7,5 pts)" },
          ].map((x) => (
            <Card key={x.t} className="px-4 py-3">
              <p className="font-serif text-2xl tabular">{inteiro(x.n)}</p>
              <p className="text-xs text-muted-foreground">{x.t}</p>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader titulo="Cursos" descricao={`${inteiro(dados.cursos.length)} pares instituição/curso · dados da DGES para ${dados.ano}`} />
        <div className="grid gap-3 border-b border-border px-5 py-4">
          <label className="relative">
            <Icone.Lupa className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setLimite(40);
              }}
              placeholder="Pesquisar curso ou instituição (ex.: economia nova, medicina porto)"
              aria-label="Pesquisar cursos"
              className="h-10 w-full rounded-md border border-border bg-input pl-9 pr-3 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25"
            />
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Selecao aria-label="Distrito" value={distrito} onChange={(e) => setDistrito(e.target.value)}>
              <option value="">Todos os distritos</option>
              {distritos.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Selecao>
            <Selecao aria-label="Tipo de instituição" value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)}>
              <option value="">Todas as instituições</option>
              <option value="U">Universidades</option>
              <option value="P">Politécnicos</option>
            </Selecao>
            <Selecao aria-label="Ensino público ou privado" value={ensino} onChange={(e) => setEnsino(e.target.value as typeof ensino)}>
              <option value="">Público e privado</option>
              <option value="pub">Só público</option>
              <option value="priv">Só privado</option>
            </Selecao>
            <Selecao aria-label="Ordenar" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)}>
              <option value="relevancia">Onde entras</option>
              <option value="margem">Maior folga</option>
              <option value="ultimo">Último colocado</option>
              <option value="nome">Nome</option>
            </Selecao>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Interruptor ligado={soPosso} onChange={(v) => { setSoPosso(v); setLimite(40); }}>
              Só onde posso concorrer
            </Interruptor>
            <Interruptor ligado={soFav} onChange={(v) => { setSoFav(v); setLimite(40); }}>
              Só favoritos ({estado.favoritos.length})
            </Interruptor>
          </div>
        </div>

        <p className="px-5 py-2 text-xs text-muted-foreground">
          {inteiro(filtrados.length)} resultados
          {S === null && " · adiciona a tua média para veres a nota de candidatura"}
          {S !== null && !temExames && " · adiciona os teus exames para veres onde entras"}
        </p>

        {filtrados.length === 0 ? (
          <p className="px-5 pb-8 pt-4 text-center text-sm text-muted-foreground">Nenhum curso corresponde aos filtros.</p>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {filtrados.slice(0, limite).map((a) => (
              <LinhaCurso
                key={a.curso.id}
                a={a}
                aberto={aberto === a.curso.id}
                alternar={() => setAberto(aberto === a.curso.id ? null : a.curso.id)}
              />
            ))}
          </ul>
        )}
        {filtrados.length > limite && (
          <div className="border-t border-border p-3 text-center">
            <button
              type="button"
              onClick={() => setLimite(limite + 60)}
              className="h-9 rounded-md px-4 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Mostrar mais ({inteiro(filtrados.length - limite)} restantes)
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}
