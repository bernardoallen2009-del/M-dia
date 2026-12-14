"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  REGIMES,
  calcularMedia,
  pontosPara,
  valido,
  type Regime,
  type ResultadoDisciplina,
} from "@/lib/calculo";
import {
  BIENAIS,
  CURSOS,
  LINGUAS,
  TIPO,
  anuaisOpcoes,
  bienaisOpcoes,
  plano,
  type Curso,
  type SlotId,
} from "@/lib/curriculo";
import { lerMediaManual, useAluno } from "@/lib/estado";
import { EXAMES, ORDEM_EXAMES } from "@/lib/exames";
import { duasTrunc, inteiro, um } from "@/lib/formato";
import { Botao, CampoNumero, Card, CardHeader, Etiqueta, Icone, Interruptor, Segmentado, Selecao, cx } from "./ui";

/** Botão no topo da página para apagar tudo o que está guardado (com confirmação). */
export function ApagarTudo() {
  const { limpar } = useAluno();
  const [confirmar, setConfirmar] = useState(false);
  const [feito, setFeito] = useState(false);
  useEffect(() => {
    if (!feito) return;
    const t = setTimeout(() => setFeito(false), 3000);
    return () => clearTimeout(t);
  }, [feito]);

  if (confirmar)
    return (
      <div
        role="alertdialog"
        aria-label="Confirmar apagar tudo"
        onKeyDown={(e) => e.key === "Escape" && setConfirmar(false)}
        className="inline-flex flex-wrap items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 py-1.5 pl-3 pr-1.5 text-sm"
      >
        <span>Apagar notas, exames e favoritos guardados neste dispositivo?</span>
        <span className="flex gap-1.5">
          <Botao
            className="h-8 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={() => {
              limpar();
              setConfirmar(false);
              setFeito(true);
            }}
          >
            Apagar tudo
          </Botao>
          <Botao variante="fantasma" className="h-8" autoFocus onClick={() => setConfirmar(false)}>
            Cancelar
          </Botao>
        </span>
      </div>
    );

  return (
    <div className="flex items-center gap-3">
      <Botao className="h-8 px-2.5 text-muted-foreground hover:text-foreground" onClick={() => setConfirmar(true)}>
        <Icone.Lixo /> Limpar tudo
      </Botao>
      <span role="status" className="text-xs text-muted-foreground">
        {feito ? "Dados apagados." : ""}
      </span>
    </div>
  );
}

export function PainelCurso() {
  const { estado, definirCurso, atualizar } = useAluno();
  return (
    <Card>
      <CardHeader titulo="O teu curso" descricao="Escolhe o curso científico-humanístico e quando acabas o 12.º ano." />
      <div className="grid gap-4 px-5 py-4">
        <Segmentado<Curso>
          rotulo="Curso"
          valor={estado.curso}
          onChange={definirCurso}
          className="grid-cols-2"
          opcoes={(Object.keys(CURSOS) as Curso[]).map((c) => ({
            valor: c,
            texto: (
              <>
                <span className="sm:hidden">{CURSOS[c].curto}</span>
                <span className="hidden sm:inline">{CURSOS[c].nome}</span>
              </>
            ),
          }))}
        />
        <div className="grid gap-1.5">
          <label htmlFor="regime" className="text-sm text-muted-foreground">
            Regras que se aplicam
          </label>
          <Selecao
            id="regime"
            value={estado.regime}
            onChange={(e) => atualizar((s) => ({ ...s, regime: e.target.value as Regime, contam: null }))}
          >
            {(Object.keys(REGIMES) as Regime[]).map((r) => (
              <option key={r} value={r}>
                {REGIMES[r].nome}
              </option>
            ))}
          </Selecao>
          <p className="text-xs text-muted-foreground">{REGIMES[estado.regime].detalhe}</p>
        </div>
      </div>
    </Card>
  );
}

const ANOS = [10, 11, 12] as const;

function NomeDisciplina({ l }: { l: ResultadoDisciplina }) {
  const { estado, atualizar } = useAluno();
  const set = (slot: "le" | "b1" | "b2" | "a1" | "a2", v: string) =>
    atualizar((s) => ({ ...s, escolhas: { ...s.escolhas, [slot]: v }, contam: null }));

  if (l.slot === "le") {
    return (
      <Selecao aria-label="Língua estrangeira" value={estado.escolhas.le} onChange={(e) => set("le", e.target.value)}>
        {Object.entries(LINGUAS).map(([k, x]) => (
          <option key={k} value={k}>
            {x.nome}
          </option>
        ))}
      </Selecao>
    );
  }

  if (l.slot === "b1" || l.slot === "b2") {
    const { doCurso, outras } = bienaisOpcoes(estado.curso);
    const outro = l.slot === "b1" ? estado.escolhas.b2 : estado.escolhas.b1;
    return (
      <Selecao aria-label="Disciplina bienal" value={estado.escolhas[l.slot]} onChange={(e) => set(l.slot as "b1", e.target.value)}>
        <optgroup label={`Do curso de ${CURSOS[estado.curso].nome}`}>
          {doCurso.map((k) => (
            <option key={k} value={k} disabled={k === outro}>
              {BIENAIS[k].nome}
            </option>
          ))}
        </optgroup>
        <optgroup label="De outros cursos (percurso próprio)">
          {outras.map((k) => (
            <option key={k} value={k} disabled={k === outro}>
              {BIENAIS[k].nome}
            </option>
          ))}
        </optgroup>
      </Selecao>
    );
  }
  if (l.slot === "a1" || l.slot === "a2") {
    const outro = l.slot === "a1" ? estado.escolhas.a2 : estado.escolhas.a1;
    return (
      <Selecao aria-label="Disciplina anual do 12.º ano" value={estado.escolhas[l.slot]} onChange={(e) => set(l.slot as "a1", e.target.value)}>
        {anuaisOpcoes(estado.curso, l.slot).map((n) => (
          <option key={n} value={n} disabled={n === outro}>
            {n}
          </option>
        ))}
      </Selecao>
    );
  }
  return <span className="block truncate text-sm">{l.nome}</span>;
}

function Vazio() {
  return <div className="grid h-9 place-items-center rounded-md bg-muted/50 text-xs text-muted-foreground/60">—</div>;
}

function LinhaDisciplina({
  l,
  contam,
  alternarConta,
}: {
  l: ResultadoDisciplina;
  contam: SlotId[];
  alternarConta: (s: SlotId) => void;
}) {
  const { estado, definirNota, definirExame } = useAluno();
  const r = REGIMES[estado.regime];
  const anos = TIPO[l.tipo].anos;
  const notas = estado.notas[l.slot] ?? [];
  const exameConta = r.pesoExame !== null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_repeat(3,3.1rem)_4.4rem_2.4rem_2.9rem]">
      <div className="flex min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1">
          <NomeDisciplina l={l} />
        </div>
        <Etiqueta className="hidden md:inline-flex">
          {TIPO[l.tipo].nome}
          {r.ponderada && <span className="font-mono">×{TIPO[l.tipo].peso}</span>}
        </Etiqueta>
      </div>

      <div
        className={cx(
          "grid h-9 min-w-12 place-items-center rounded-md font-mono text-sm tabular sm:order-1",
          l.cfd === null ? "text-muted-foreground/60" : l.cfd < 10 ? "bg-destructive/10 text-destructive" : "bg-accent/45",
        )}
        title="Classificação final da disciplina"
      >
        {l.cfd ?? "—"}
      </div>

      <div className="col-span-2 grid grid-cols-5 gap-2 sm:col-span-1 sm:contents">
        {ANOS.map((a) => (
          <div key={a} className="grid gap-1">
            <span className="text-center text-[0.7rem] text-muted-foreground sm:hidden">{a}.º</span>
            {anos.includes(a) ? (
              <CampoNumero
                rotulo={`${l.nome}, ${a}.º ano`}
                value={notas[a - 10] ?? null}
                onChange={(v) => definirNota(l.slot, a, v)}
              />
            ) : (
              <Vazio />
            )}
          </div>
        ))}
        <div className="grid gap-1">
          <span className="text-center text-[0.7rem] text-muted-foreground sm:hidden">Exame</span>
          {l.exame ? (
            <CampoNumero
              rotulo={`Exame de ${EXAMES[l.exame]?.nome ?? l.nome} (0–200 pontos)${l.soAcesso ? " — só para acesso" : ""}`}
              value={estado.exames[l.exame] ?? null}
              onChange={(v) => definirExame(l.exame!, v)}
              max={200}
              placeholder="pts"
              destaque={l.contaExame}
            />
          ) : (
            <Vazio />
          )}
        </div>
        <div className="grid gap-1">
          <span className="text-center text-[0.7rem] text-muted-foreground sm:hidden">Conta</span>
          <div className="grid h-9 place-items-center">
            {!exameConta || !l.exame ? null : l.slot === "port" ? (
              <span title="Português é sempre obrigatório" className="grid size-5 place-items-center rounded-sm bg-primary text-primary-foreground">
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={3}>
                  <path d="m5 12 5 5 9-10" />
                </svg>
              </span>
            ) : l.exameOpcional ? (
              <input
                type="checkbox"
                aria-label={`O exame de ${l.nome} conta para a média`}
                checked={contam.includes(l.slot)}
                onChange={() => alternarConta(l.slot)}
                className="size-4.5 cursor-pointer accent-(--primary)"
              />
            ) : null}
          </div>
        </div>
      </div>

      {l.avisos.length > 0 && (
        <p className="col-span-2 text-xs text-warn sm:order-2 sm:col-span-7">{l.avisos.join(" ")}</p>
      )}
      {l.soAcesso && valido(l.pontosExame) && (
        <p className="col-span-2 text-xs text-muted-foreground sm:order-2 sm:col-span-7">
          O exame de {l.nome} não entra na média do secundário: conta só como prova de ingresso nos cursos que o pedem.
        </p>
      )}
    </div>
  );
}

export function TabelaDisciplinas() {
  const { estado, resultado, contamAuto, atualizar } = useAluno();
  const contam = estado.contam ?? contamAuto;
  const r = REGIMES[estado.regime];
  const { doCurso } = bienaisOpcoes(estado.curso);
  const bienalForaDoCurso = !doCurso.includes(estado.escolhas.b1) && !doCurso.includes(estado.escolhas.b2);

  const alternarConta = (s: SlotId) =>
    atualizar((e) => {
      const atual = e.contam ?? contamAuto;
      let novo: SlotId[];
      if (atual.includes(s)) novo = atual.filter((x) => x !== s);
      else novo = [...atual, s].slice(-2);
      return { ...e, contam: novo };
    });

  const geral = resultado.linhas.filter((l) => l.componente === "geral");
  const especifica = resultado.linhas.filter((l) => l.componente === "especifica");

  return (
    <Card>
      <CardHeader
        titulo="Disciplinas e notas"
        descricao={
          <>
            Notas anuais de 0 a 20 e exames de 0 a 200 pontos.{" "}
            {r.pesoExame !== null && <>Português conta sempre; escolhe mais 2 exames para entrar na média.</>}
          </>
        }
      />
      <div className="px-5">
        <div className="hidden grid-cols-[minmax(0,1fr)_repeat(3,3.1rem)_4.4rem_2.4rem_2.9rem] gap-x-3 border-b border-border py-2 text-xs text-muted-foreground sm:grid">
          <span>Disciplina</span>
          <span className="text-center">10.º</span>
          <span className="text-center">11.º</span>
          <span className="text-center">12.º</span>
          <span className="text-center">Exame</span>
          <span className="text-center" title="O exame conta para a média">Conta</span>
          <span className="text-center" title="Classificação final da disciplina">Final</span>
        </div>
        <p className="pt-3 text-xs uppercase tracking-wide text-muted-foreground">Formação geral</p>
        <div className="divide-y divide-border">
          {geral.map((l) => (
            <LinhaDisciplina key={l.slot} l={l} contam={contam} alternarConta={alternarConta} />
          ))}
        </div>
        <p className="border-t border-border pt-3 text-xs uppercase tracking-wide text-muted-foreground">Formação específica</p>
        <div className="divide-y divide-border">
          {especifica.map((l) => (
            <LinhaDisciplina key={l.slot} l={l} contam={contam} alternarConta={alternarConta} />
          ))}
        </div>
      </div>
      <div className="grid gap-2 border-t border-border px-5 py-3 text-xs text-muted-foreground">
        {r.pesoExame !== null && (
          <div className="flex flex-wrap items-center gap-2">
            {estado.contam === null ? (
              <span>Os exames que contam são escolhidos automaticamente para te dar a melhor média.</span>
            ) : (
              <>
                <span>Escolha manual dos exames.</span>
                <button className="underline underline-offset-2 hover:text-foreground" onClick={() => atualizar((e) => ({ ...e, contam: null }))}>
                  Voltar à escolha automática
                </button>
              </>
            )}
            {contam.length !== 2 && <span className="text-warn">Escolhe 2 exames além de Português.</span>}
          </div>
        )}
        {bienalForaDoCurso && (
          <span className="text-warn">Pelo menos uma das bienais tem de ser do teu curso.</span>
        )}
      </div>
    </Card>
  );
}

/** Exames de disciplinas que o aluno não teve na escola (autoproposto): só contam como provas de ingresso. */
export function OutrosExames() {
  const { estado, definirExame, atualizar } = useAluno();
  const [novo, setNovo] = useState<string | null>(null);
  const doPlano = useMemo(
    () => new Set(plano({ curso: estado.curso, ...estado.escolhas }).map((l) => l.exame).filter(Boolean) as string[]),
    [estado.curso, estado.escolhas],
  );
  const extras = estado.extras ?? [];
  // os que o aluno juntou + os que já têm nota (ex.: metidos na página Exames ou de outro curso)
  const lista = [
    ...extras.filter((c) => EXAMES[c] && !doPlano.has(c)),
    ...ORDEM_EXAMES.filter((c) => !doPlano.has(c) && !extras.includes(c) && valido(estado.exames[c])),
  ];
  const disponiveis = ORDEM_EXAMES.filter((c) => !doPlano.has(c) && !lista.includes(c));

  const adicionar = (c: string) => {
    if (!c) return;
    atualizar((e) => ({ ...e, extras: (e.extras ?? []).includes(c) ? e.extras : [...(e.extras ?? []), c] }));
    setNovo(c);
  };
  const remover = (c: string) =>
    atualizar((e) => {
      const exames = { ...e.exames };
      delete exames[c];
      return { ...e, exames, extras: (e.extras ?? []).filter((x) => x !== c) };
    });

  return (
    <Card>
      <CardHeader
        titulo="Exames de disciplinas que não tiveste"
        descricao="Vais a exame como autoproposto a uma disciplina que não está no teu plano (por exemplo Economia A ou Geografia A para entrar num curso)? Junta-o aqui. Não entra na média do secundário — conta só como prova de ingresso."
      />
      <div className="px-5">
        {lista.length > 0 && (
          <ul className="divide-y divide-border">
            {lista.map((c) => (
              <li key={c} className="grid grid-cols-[minmax(0,1fr)_5.5rem_2.25rem] items-center gap-3 py-3">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate text-sm">{EXAMES[c].nome}</span>
                  <span className="font-mono text-xs text-muted-foreground">{c}</span>
                </span>
                <CampoNumero
                  rotulo={`Exame de ${EXAMES[c].nome} como autoproposto (0–200 pontos)`}
                  value={estado.exames[c] ?? null}
                  onChange={(v) => definirExame(c, v)}
                  max={200}
                  placeholder="pts"
                  autoFocus={novo === c}
                />
                <button
                  type="button"
                  onClick={() => remover(c)}
                  aria-label={`Remover o exame de ${EXAMES[c].nome}`}
                  title="Remover"
                  className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Icone.Fechar />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className={cx("pb-4", lista.length ? "border-t border-border pt-3" : "pt-4")}>
          <Selecao aria-label="Adicionar exame de outra disciplina" value="" onChange={(e) => adicionar(e.target.value)} className="sm:max-w-xs">
            <option value="" disabled>
              + Adicionar exame…
            </option>
            {disponiveis.map((c) => (
              <option key={c} value={c}>
                {EXAMES[c].nome} ({c})
              </option>
            ))}
          </Selecao>
        </div>
      </div>
    </Card>
  );
}

function Linha({ rotulo, valor, sub }: { rotulo: string; valor: React.ReactNode; sub?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <span className="text-sm text-muted-foreground">{rotulo}</span>
      <span className="text-right">
        <span className="font-mono text-base tabular">{valor}</span>
        {sub && <span className="ml-1 text-xs text-muted-foreground">{sub}</span>}
      </span>
    </div>
  );
}

export function Resultado() {
  const { estado, resultado, contamAuto, atualizar, S } = useAluno();
  const r = REGIMES[estado.regime];
  const contam = estado.contam ?? contamAuto;
  const escolhas = useMemo(() => ({ curso: estado.curso, ...estado.escolhas }), [estado.curso, estado.escolhas]);

  const alternativa = useMemo(() => {
    if (estado.contam === null || r.pesoExame === null) return null;
    const a = calcularMedia(escolhas, estado.notas, estado.exames, estado.regime, contamAuto);
    if (a.media === null || resultado.media === null || a.media <= resultado.media + 1e-9) return null;
    return a.media;
  }, [estado.contam, estado.notas, estado.exames, estado.regime, escolhas, contamAuto, resultado.media, r.pesoExame]);

  const simples = useMemo(() => {
    if (!r.ponderada) return null;
    const cfds = resultado.linhas.map((l) => l.cfd).filter((x): x is number => x !== null);
    return cfds.length ? cfds.reduce((a, b) => a + b, 0) / cfds.length : null;
  }, [r.ponderada, resultado.linhas]);

  const manual = estado.usarManual;
  const mManual = lerMediaManual(estado.mediaManual);
  const media = manual ? mManual : resultado.media;

  const nomesContam = ["port" as SlotId, ...contam]
    .map((s) => resultado.linhas.find((l) => l.slot === s))
    .filter(Boolean)
    .map((l) => l!.nome);

  const pesos = useMemo(() => {
    const tot = { T: 0, B: 0, A: 0 };
    let den = 0;
    for (const l of resultado.linhas) {
      tot[l.tipo] += l.peso;
      den += l.peso;
    }
    return den ? { T: tot.T / den, B: tot.B / den, A: tot.A / den } : null;
  }, [resultado.linhas]);

  return (
    <Card>
      <div className="px-5 pb-2 pt-5">
        <p className="text-sm text-muted-foreground">Média do secundário</p>
        <p className="mt-1 font-serif text-5xl leading-none tracking-tight tabular">
          {media === null ? "—" : manual ? um(media) : duasTrunc(media)}
        </p>
        {!manual && media !== null && !resultado.completa && (
          <p className="mt-2 text-xs text-warn">Provisória — faltam notas.</p>
        )}
      </div>
      <div className="divide-y divide-border px-5">
        {!manual && <Linha rotulo="No diploma" valor={resultado.diploma ?? "—"} sub="valores" />}
        <Linha rotulo="Para a candidatura" valor={S === null ? "—" : inteiro(S)} sub="pontos" />
      </div>

      {!manual && r.pesoExame !== null && (
        <div className="border-t border-border px-5 py-3 text-sm">
          <p className="text-muted-foreground">Exames que contam ({r.pesoExame}%)</p>
          <p className="mt-0.5">{nomesContam.join(" · ")}</p>
          {alternativa !== null && (
            <button
              className="mt-2 text-left text-xs text-primary underline underline-offset-2"
              onClick={() => atualizar((e) => ({ ...e, contam: null }))}
            >
              Com outra escolha de exames a média seria {duasTrunc(alternativa)} — usar essa
            </button>
          )}
        </div>
      )}

      {!manual && pesos && r.ponderada && (
        <div className="border-t border-border px-5 py-3">
          <p className="mb-2 text-xs text-muted-foreground">Peso de cada tipo de disciplina na média</p>
          <div className="flex h-2 overflow-hidden rounded-full bg-muted">
            <div className="bg-chart-1" style={{ width: `${pesos.T * 100}%` }} />
            <div className="bg-chart-2" style={{ width: `${pesos.B * 100}%` }} />
            <div className="bg-chart-5 dark:bg-chart-4" style={{ width: `${pesos.A * 100}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="inline-block size-2 rounded-full bg-chart-1" />Trienais {Math.round(pesos.T * 100)}%</span>
            <span className="flex items-center gap-1"><span className="inline-block size-2 rounded-full bg-chart-2" />Bienais {Math.round(pesos.B * 100)}%</span>
            <span className="flex items-center gap-1"><span className="inline-block size-2 rounded-full bg-chart-5 dark:bg-chart-4" />Anuais {Math.round(pesos.A * 100)}%</span>
          </div>
          {simples !== null && resultado.media !== null && Math.abs(simples - resultado.media) >= 0.005 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Com a média simples antiga terias {duasTrunc(simples)}.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-3 border-t border-border px-5 py-4">
        <Interruptor
          ligado={manual}
          onChange={(v) => atualizar((e) => ({ ...e, usarManual: v }))}
        >
          Já sei a minha média
        </Interruptor>
        {manual && (
          <div className="grid gap-1">
            <CampoNumero
              rotulo="Média do secundário (0 a 20)"
              decimal
              value={mManual}
              onChange={(v) => atualizar((e) => ({ ...e, mediaManual: v === null ? "" : String(v) }))}
              placeholder="ex.: 17,4"
              className="text-left"
            />
            <p className="text-xs text-muted-foreground">Usa a média com décimas da tua ficha ENES (ex.: 17,4).</p>
          </div>
        )}
        <Link
          href="/cursos"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary text-sm text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Ver onde posso entrar <Icone.Seta />
        </Link>
      </div>
    </Card>
  );
}

export function QuantoPreciso() {
  const { estado, resultado } = useAluno();
  const r = REGIMES[estado.regime];
  if (r.pesoExame === null || estado.usarManual) return null;
  const linhas = resultado.linhas.filter((l) => l.contaExame && l.cif !== null && l.cif >= 10);
  if (!linhas.length) return null;
  return (
    <Card>
      <CardHeader
        titulo="Quanto preciso no exame?"
        descricao={`O exame move a nota da disciplina um ${r.pesoExame === 25 ? "quarto" : "pouco menos de um terço"} da diferença entre o exame e a nota interna.`}
      />
      <div className="overflow-x-auto px-5 py-2">
        <table className="w-full min-w-md text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-2 font-normal">Disciplina</th>
              <th className="py-2 text-center font-normal">Interna</th>
              <th className="py-2 text-center font-normal">Para não descer</th>
              <th className="py-2 text-center font-normal">Para subir 1</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {linhas.map((l) => {
              const manter = pontosPara(l.cif!, l.cif!, r.pesoExame!);
              const subir = l.cif! < 20 ? pontosPara(l.cif!, l.cif! + 1, r.pesoExame!) : null;
              return (
                <tr key={l.slot}>
                  <td className="py-2.5">{l.nome}</td>
                  <td className="py-2.5 text-center font-mono tabular">{l.cif}</td>
                  <td className="py-2.5 text-center font-mono tabular">{manter ?? "—"}</td>
                  <td className="py-2.5 text-center font-mono tabular">
                    {subir === null ? <span className="text-xs text-muted-foreground">impossível</span> : subir}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="py-2 text-xs text-muted-foreground">Valores em pontos (0–200). O exame converte-se em valores arredondando às unidades (145 → 15).</p>
      </div>
    </Card>
  );
}

export function BarraMovel() {
  const { S, resultado, estado } = useAluno();
  const media = estado.usarManual ? lerMediaManual(estado.mediaManual) : resultado.media;
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-baseline gap-4">
          <span>
            <span className="text-xs text-muted-foreground">Média </span>
            <span className="font-serif text-2xl tabular">{media === null ? "—" : estado.usarManual ? um(media) : duasTrunc(media)}</span>
          </span>
          <span>
            <span className="text-xs text-muted-foreground">Candidatura </span>
            <span className="font-mono tabular">{S ?? "—"}</span>
          </span>
        </div>
        <Link href="/cursos" className="inline-flex h-9 items-center gap-1 rounded-md bg-primary px-3 text-sm text-primary-foreground">
          Cursos <Icone.Seta />
        </Link>
      </div>
    </div>
  );
}
