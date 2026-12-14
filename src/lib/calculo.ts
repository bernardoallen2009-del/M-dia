// Regras de cálculo — Portaria 226-A/2018 (red. Portaria 278/2023), Despacho Normativo 3/2026,
// DL 296-A/98 (red. DL 64-A/2023 e DL 56/2026) e Portaria 219/2026/1 (Regulamento do CNA 2026).

import { TIPO, plano, type Escolhas, type LinhaPlano, type SlotId } from "./curriculo";
import { exameParaProva, type NotasExames } from "./exames";

export type Regime = "atual" | "2025" | "antigo";

export const REGIMES: Record<Regime, { nome: string; detalhe: string; pesoExame: number | null; ponderada: boolean }> = {
  atual: {
    nome: "Acabo o 12.º em 2025/26 ou depois",
    detalhe: "Exames valem 25% · média ponderada (trienais ×3, bienais ×2, anuais ×1)",
    pesoExame: 25,
    ponderada: true,
  },
  "2025": {
    nome: "Acabei o 12.º em 2024/25",
    detalhe: "Exames valem 30% · média simples",
    pesoExame: 30,
    ponderada: false,
  },
  antigo: {
    nome: "Acabei entre 2019/20 e 2023/24",
    detalhe: "Exames não contavam para a média · média simples",
    pesoExame: null,
    ponderada: false,
  },
};

/** Arredondamento às unidades (0,5 arredonda para cima). */
export const arred = (x: number) => Math.floor(x + 0.5 + 1e-9);
/** Pontos do exame (0–200) → valores (0–20), arredondado às unidades. */
export const valoresExame = (pontos: number) => arred(pontos / 10);
/** Nota de candidatura: arredondada às décimas, 0,05 arredonda para cima. */
export const arredDecima = (x: number) => Math.floor(x * 10 + 0.5 + 1e-9) / 10;

export const valido = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

export type NotasAnuais = (number | null)[]; // [10.º, 11.º, 12.º]

export interface ResultadoDisciplina extends LinhaPlano {
  peso: number;
  cif: number | null;
  mediaAnual: number | null;
  completa: boolean;
  pontosExame: number | null;
  contaExame: boolean;
  autoproposto: boolean;
  cfd: number | null;
  avisos: string[];
}

export function cfdInterno(cif: number, pontos: number, pesoPct: number): number {
  return arred((cif * (100 - pesoPct) + valoresExame(pontos) * pesoPct) / 100);
}

function avaliarDisciplina(
  l: LinhaPlano,
  notas: NotasAnuais | undefined,
  exames: NotasExames,
  regime: Regime,
  conta: boolean,
): ResultadoDisciplina {
  const anos = TIPO[l.tipo].anos;
  const vals = anos.map((a) => notas?.[a - 10]).filter(valido);
  const completa = vals.length === anos.length;
  const mediaAnual = vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
  const cif = mediaAnual === null ? null : arred(mediaAnual);
  const ultima = notas?.[anos[anos.length - 1] - 10];
  const r = REGIMES[regime];
  const pontos = l.exame && valido(exames[l.exame]) ? exames[l.exame] : null;
  const contaExame = r.pesoExame !== null && (l.slot === "port" || conta) && !!l.exame && !l.soAcesso;
  const avisos: string[] = [];
  let cfd = cif;
  let autoproposto = false;

  if (contaExame && cif !== null) {
    const semCondicoes = cif < 10 || (completa && valido(ultima) && ultima < 8);
    if (pontos === null) {
      avisos.push("Sem nota de exame: conta só a nota interna (provisório).");
    } else if (semCondicoes) {
      autoproposto = true;
      cfd = valoresExame(pontos);
      avisos.push("Nota interna abaixo de 10 (ou < 8 no último ano): fazes exame como autoproposto e a nota final é a do exame.");
    } else {
      cfd = cfdInterno(cif, pontos, r.pesoExame!);
    }
  }
  if (cfd !== null && cfd < 10 && completa) avisos.push("Nota final abaixo de 10: disciplina por concluir.");
  if (completa && valido(ultima) && ultima < 8 && !contaExame)
    avisos.push("Menos de 8 no último ano: não há aprovação por frequência.");

  return {
    ...l,
    peso: REGIMES[regime].ponderada ? TIPO[l.tipo].peso : 1,
    cif,
    mediaAnual,
    completa,
    pontosExame: pontos,
    contaExame,
    autoproposto,
    cfd,
    avisos,
  };
}

export interface ResultadoMedia {
  linhas: ResultadoDisciplina[];
  num: number;
  den: number;
  media: number | null; // exata
  diploma: number | null; // arredondada às unidades
  acesso: number | null; // pontos 0–200: décimas sem arredondamento × 10
  completa: boolean;
  contam: SlotId[];
}

export const SLOTS_EXAME: SlotId[] = ["tri", "b1", "b2", "fil"];

function mediaDe(linhas: ResultadoDisciplina[]) {
  let num = 0;
  let den = 0;
  for (const l of linhas) {
    if (l.cfd === null) continue;
    num += l.peso * l.cfd;
    den += l.peso;
  }
  return { num, den };
}

export function calcularMedia(
  escolhas: Escolhas,
  notas: Partial<Record<SlotId, NotasAnuais>>,
  exames: NotasExames,
  regime: Regime,
  contam: SlotId[],
): ResultadoMedia {
  const linhas = plano(escolhas).map((l) => avaliarDisciplina(l, notas[l.slot], exames, regime, contam.includes(l.slot)));
  const { num, den } = mediaDe(linhas);
  const media = den ? num / den : null;
  return {
    linhas,
    num,
    den,
    media,
    diploma: media === null ? null : arred(media),
    acesso: den ? Math.floor((10 * num) / den) : null,
    completa: linhas.every((l) => l.completa) && den > 0,
    contam,
  };
}

/** Escolhe os 2 exames (além de Português) que maximizam a média. */
export function melhoresExames(
  escolhas: Escolhas,
  notas: Partial<Record<SlotId, NotasAnuais>>,
  exames: NotasExames,
  regime: Regime,
): SlotId[] {
  const linhas = plano(escolhas);
  const temExame = (s: SlotId) => {
    const e = linhas.find((l) => l.slot === s)?.exame;
    return !!e && valido(exames[e]);
  };
  let melhor: { par: SlotId[]; media: number; comNota: number } | null = null;
  for (let i = 0; i < SLOTS_EXAME.length; i++)
    for (let j = i + 1; j < SLOTS_EXAME.length; j++) {
      const par = [SLOTS_EXAME[i], SLOTS_EXAME[j]];
      const r = calcularMedia(escolhas, notas, exames, regime, par);
      const media = r.den ? r.num / r.den : 0;
      const comNota = par.filter(temExame).length;
      if (
        !melhor ||
        media > melhor.media + 1e-9 ||
        (Math.abs(media - melhor.media) < 1e-9 && comNota > melhor.comNota)
      )
        melhor = { par, media, comNota };
    }
  return melhor!.par;
}

/** Pontos mínimos no exame para a CFD atingir `alvo` (null se impossível). */
export function pontosPara(cif: number, alvo: number, pesoPct: number): number | null {
  for (let p = 0; p <= 200; p++) if (cfdInterno(cif, p, pesoPct) >= alvo) return p;
  return null;
}

// ───────────────────────── Candidatura ─────────────────────────

export type Elenco = [string, number | null][];

export interface CursoDGES {
  id: string;
  ic: string;
  cc: string;
  n: string;
  i: string;
  g: "L" | "MI" | "P";
  t: "U" | "P";
  pub: boolean;
  cn: "N" | "I" | "L" | "A" | null;
  d: string | null;
  a: string;
  v: number | null;
  e: Elenco[] | null;
  ps: number | null;
  pp: number | null;
  pr: number | null;
  mp: number | null;
  mn: number | null;
  pq: string | null;
  rg: string | null;
  ob: string | null;
  /** nota do último colocado (contingente geral) por ano: [1.ª fase, 2.ª fase, 3.ª fase] */
  u: Record<string, (number | null)[]>;
  /** resultados de cada fase do último concurso: vagas, colocados e vagas sobrantes */
  rf: (ResultadoFase | null)[] | null;
}

export interface ResultadoFase {
  v: number | null;
  c: number | null;
  s: number | null;
}

export interface ProvaAvaliada {
  prova: string;
  peso: number;
  exame: string | null;
  pontos: number | null;
}

export interface ElencoAvaliado {
  provas: ProvaAvaliada[];
  completo: boolean;
  faltam: string[];
  abaixoMin: string[];
  nc: number | null;
  ncExata: number | null;
  valido: boolean;
}

export function pesoProva(curso: CursoDGES, elenco: Elenco, idx: number): number {
  const w = elenco[idx][1];
  return w ?? (curso.pp ?? 0) / elenco.length;
}

export function avaliarElenco(curso: CursoDGES, elenco: Elenco, S: number | null, exames: NotasExames): ElencoAvaliado {
  const provas: ProvaAvaliada[] = elenco.map(([prova], i) => {
    const m = exameParaProva(prova, exames);
    return { prova, peso: pesoProva(curso, elenco, i), exame: m?.exame ?? null, pontos: m?.pontos ?? null };
  });
  const faltam = provas.filter((p) => p.pontos === null).map((p) => p.prova);
  const min = curso.mp ?? 95;
  const abaixoMin = provas.filter((p) => p.pontos !== null && p.pontos < min).map((p) => p.prova);
  const completo = faltam.length === 0;
  let ncExata: number | null = null;
  if (completo && S !== null && curso.ps !== null) {
    ncExata = (S * curso.ps) / 100 + provas.reduce((s, p) => s + (p.pontos! * p.peso) / 100, 0);
  }
  const nc = ncExata === null ? null : arredDecima(ncExata);
  const valido = completo && abaixoMin.length === 0 && nc !== null && nc >= (curso.mn ?? 95);
  return { provas, completo, faltam, abaixoMin, nc, ncExata, valido };
}

export type Estado = "info" | "faltam" | "minimo" | "ok";
export type Posicao = "entra" | "perto" | "abaixo" | "sem-dados";

export interface CursoAvaliado {
  curso: CursoDGES;
  estado: Estado;
  elencos: ElencoAvaliado[];
  melhor: ElencoAvaliado | null;
  ultimo: { ano: string; nota: number } | null;
  sobraram: boolean;
  margem: number | null;
  posicao: Posicao | null;
  /** provas em falta no elenco mais próximo de estar completo */
  faltamMin: string[];
}

export function ultimoColocado(c: CursoDGES): { ano: string; nota: number } | null {
  const anos = Object.keys(c.u).sort().reverse();
  for (const a of anos) {
    const v = c.u[a]?.[0];
    if (valido(v)) return { ano: a, nota: v };
  }
  return null;
}

export function avaliarCurso(c: CursoDGES, S: number | null, exames: NotasExames): CursoAvaliado {
  const ultimo = ultimoColocado(c);
  const f1 = c.rf?.[0];
  const sobraram = !!(f1 && valido(f1.s) && f1.s > 0);
  if (!c.e || !c.e.length) {
    return { curso: c, estado: "info", elencos: [], melhor: null, ultimo, sobraram, margem: null, posicao: null, faltamMin: [] };
  }
  const elencos = c.e.map((e) => avaliarElenco(c, e, S, exames));
  const validos = elencos.filter((e) => e.valido);
  const completos = elencos.filter((e) => e.completo);
  const pool = validos.length ? validos : completos;
  let melhor: ElencoAvaliado | null = null;
  for (const e of pool) if (!melhor || (e.nc ?? -1) > (melhor.nc ?? -1)) melhor = e;
  const estado: Estado = validos.length ? "ok" : completos.length ? "minimo" : "faltam";
  const faltamMin = completos.length
    ? []
    : elencos.reduce((acc, e) => (e.faltam.length < acc.length ? e.faltam : acc), elencos[0].faltam);

  let margem: number | null = null;
  let posicao: Posicao | null = null;
  if (estado === "ok" && melhor?.nc !== null && melhor) {
    if (ultimo) margem = Math.round((melhor.nc! - ultimo.nota) * 10) / 10;
    if (sobraram) posicao = "entra";
    else if (margem === null) posicao = "sem-dados";
    else if (margem >= 0) posicao = "entra";
    else if (margem >= -7.5) posicao = "perto";
    else posicao = "abaixo";
  }
  return { curso: c, estado, elencos, melhor, ultimo, sobraram, margem, posicao, faltamMin };
}

/** Pontos necessários numa prova do elenco para a nota de candidatura chegar a `alvo`. */
export function pontosNecessarios(curso: CursoDGES, el: ElencoAvaliado, idx: number, S: number, alvo: number): number | null {
  const p = el.provas[idx];
  const resto =
    (S * (curso.ps ?? 0)) / 100 +
    el.provas.reduce((s, q, i) => (i === idx || q.pontos === null ? s : s + (q.pontos * q.peso) / 100), 0);
  const precisa = Math.ceil((((alvo - 0.05 - resto) * 100) / p.peso) - 1e-9);
  return Math.max(0, precisa);
}
