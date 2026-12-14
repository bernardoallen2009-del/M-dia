// Planos curriculares dos cursos científico-humanísticos
// Fonte: Portaria n.º 226-A/2018, anexos I a IV (matrizes curriculares).

import type { CodigoExame } from "./exames";

export type Curso = "CT" | "CSE" | "LH" | "AV";
export type Tipo = "T" | "B" | "A";
export type Ano = 10 | 11 | 12;
export type SlotId = "port" | "le" | "fil" | "ef" | "tri" | "b1" | "b2" | "a1" | "a2";

export const CURSOS: Record<Curso, { nome: string; curto: string }> = {
  CT: { nome: "Ciências e Tecnologias", curto: "Ciências e Tec." },
  CSE: { nome: "Ciências Socioeconómicas", curto: "Socioeconómicas" },
  LH: { nome: "Línguas e Humanidades", curto: "Humanidades" },
  AV: { nome: "Artes Visuais", curto: "Artes Visuais" },
};

export const TIPO: Record<Tipo, { nome: string; peso: number; anos: Ano[] }> = {
  T: { nome: "Trienal", peso: 3, anos: [10, 11, 12] },
  B: { nome: "Bienal", peso: 2, anos: [10, 11] },
  A: { nome: "Anual", peso: 1, anos: [12] },
};

export interface Bienal {
  nome: string;
  exame?: CodigoExame;
}

export const BIENAIS: Record<string, Bienal> = {
  bg: { nome: "Biologia e Geologia", exame: "702" },
  fq: { nome: "Física e Química A", exame: "715" },
  gd: { nome: "Geometria Descritiva A", exame: "708" },
  eco: { nome: "Economia A", exame: "712" },
  geo: { nome: "Geografia A", exame: "719" },
  histB: { nome: "História B", exame: "723" },
  latA: { nome: "Latim A", exame: "732" },
  litP: { nome: "Literatura Portuguesa", exame: "734" },
  macs: { nome: "Matemática Aplicada às Ciências Sociais", exame: "835" },
  matB: { nome: "Matemática B", exame: "735" },
  hca: { nome: "História da Cultura e das Artes", exame: "724" },
  espC: { nome: "Espanhol (continuação)", exame: "847" },
  esp: { nome: "Espanhol (iniciação)", exame: "547" },
  fra: { nome: "Francês", exame: "517" },
  ale: { nome: "Alemão", exame: "501" },
  ita: { nome: "Italiano", exame: "849" },
  man: { nome: "Mandarim", exame: "848" },
};

/** Língua estrangeira da formação geral (bienal). O exame não entra na média do secundário: serve só como prova de ingresso. */
export const LINGUAS: Record<string, { nome: string; exame?: CodigoExame }> = {
  ing: { nome: "Inglês", exame: "550" },
  fra: { nome: "Francês", exame: "517" },
  esp: { nome: "Espanhol", exame: "847" },
  outra: { nome: "Outra língua" },
};

const TRIENAL: Record<Curso, { nome: string; exame: CodigoExame }> = {
  CT: { nome: "Matemática A", exame: "635" },
  CSE: { nome: "Matemática A", exame: "635" },
  LH: { nome: "História A", exame: "623" },
  AV: { nome: "Desenho A", exame: "706" },
};

/** Bienais da formação específica de cada curso (pelo menos uma tem de ser desta lista). */
export const BIENAIS_CURSO: Record<Curso, string[]> = {
  CT: ["bg", "fq", "gd"],
  CSE: ["eco", "geo", "histB"],
  LH: ["geo", "latA", "litP", "macs", "espC", "esp", "fra", "ale", "ita", "man"],
  AV: ["gd", "matB", "hca"],
};

const ANUAIS_D: Record<Curso, string[]> = {
  CT: ["Biologia", "Física", "Geologia", "Química", "Materiais e Tecnologias"],
  CSE: ["Economia C", "Geografia C", "Sociologia"],
  LH: [
    "Psicologia B", "Filosofia A", "Geografia C", "Latim B", "Língua Estrangeira",
    "Literaturas de Língua Portuguesa", "Sociologia",
  ],
  AV: ["Oficina de Artes", "Oficina de Design", "Oficina de Multimédia B", "Materiais e Tecnologias"],
};

const ANUAIS_E = [
  "Psicologia B", "Direito", "Economia C", "Filosofia A", "Geografia C", "Ciência Política",
  "Antropologia", "Aplicações Informáticas B", "Clássicos da Literatura", "Grego",
  "Língua Estrangeira", "Teatro", "Oferta de Escola",
];

export function anuaisOpcoes(curso: Curso, slot: "a1" | "a2"): string[] {
  if (slot === "a1") return ANUAIS_D[curso];
  const todas = [...ANUAIS_D[curso], ...ANUAIS_E];
  for (const c of Object.keys(ANUAIS_D) as Curso[]) todas.push(...ANUAIS_D[c]);
  return Array.from(new Set(todas));
}

export function bienaisOpcoes(curso: Curso): { doCurso: string[]; outras: string[] } {
  const doCurso = BIENAIS_CURSO[curso];
  const outras = Object.keys(BIENAIS).filter((k) => !doCurso.includes(k));
  return { doCurso, outras };
}

export interface Escolhas {
  curso: Curso;
  le: string;
  b1: string;
  b2: string;
  a1: string;
  a2: string;
}

export interface LinhaPlano {
  slot: SlotId;
  nome: string;
  tipo: Tipo;
  componente: "geral" | "especifica";
  exame?: CodigoExame;
  /** pode entrar como um dos dois exames da formação específica / Filosofia */
  exameOpcional: boolean;
  /** exame que só serve como prova de ingresso (não mexe na nota da disciplina) */
  soAcesso?: boolean;
}

export function escolhasPadrao(curso: Curso): Omit<Escolhas, "curso"> {
  const [b1, b2] = BIENAIS_CURSO[curso];
  const d = ANUAIS_D[curso];
  return { le: "ing", b1, b2, a1: d[0], a2: curso === "CT" ? "Psicologia B" : d[1] ?? ANUAIS_E[0] };
}

export function plano(e: Escolhas): LinhaPlano[] {
  const tri = TRIENAL[e.curso];
  const b1 = BIENAIS[e.b1] ?? BIENAIS[BIENAIS_CURSO[e.curso][0]];
  const b2 = BIENAIS[e.b2] ?? BIENAIS[BIENAIS_CURSO[e.curso][1]];
  const le = LINGUAS[e.le] ?? LINGUAS.ing;
  return [
    { slot: "port", nome: "Português", tipo: "T", componente: "geral", exame: "639", exameOpcional: false },
    { slot: "le", nome: le.nome, tipo: "B", componente: "geral", exame: le.exame, exameOpcional: false, soAcesso: true },
    { slot: "fil", nome: "Filosofia", tipo: "B", componente: "geral", exame: "714", exameOpcional: true },
    { slot: "ef", nome: "Educação Física", tipo: "T", componente: "geral", exameOpcional: false },
    { slot: "tri", nome: tri.nome, tipo: "T", componente: "especifica", exame: tri.exame, exameOpcional: true },
    { slot: "b1", nome: b1.nome, tipo: "B", componente: "especifica", exame: b1.exame, exameOpcional: true },
    { slot: "b2", nome: b2.nome, tipo: "B", componente: "especifica", exame: b2.exame, exameOpcional: true },
    { slot: "a1", nome: e.a1, tipo: "A", componente: "especifica", exameOpcional: false },
    { slot: "a2", nome: e.a2, tipo: "A", componente: "especifica", exameOpcional: false },
  ];
}
