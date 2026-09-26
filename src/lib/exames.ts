// Exames finais nacionais e correspondência com as provas de ingresso
// Fonte: Guia Geral de Exames 2026 (DGES), Tabelas A e B.

export type CodigoExame = string;

export const EXAMES: Record<CodigoExame, { nome: string; curto: string }> = {
  "639": { nome: "Português", curto: "Português" },
  "635": { nome: "Matemática A", curto: "Mat. A" },
  "702": { nome: "Biologia e Geologia", curto: "Bio. e Geo." },
  "715": { nome: "Física e Química A", curto: "Fís. e Quím." },
  "712": { nome: "Economia A", curto: "Economia" },
  "719": { nome: "Geografia A", curto: "Geografia" },
  "714": { nome: "Filosofia", curto: "Filosofia" },
  "623": { nome: "História A", curto: "História A" },
  "723": { nome: "História B", curto: "História B" },
  "706": { nome: "Desenho A", curto: "Desenho A" },
  "708": { nome: "Geometria Descritiva A", curto: "Geom. Descr." },
  "724": { nome: "História da Cultura e das Artes", curto: "HCA" },
  "735": { nome: "Matemática B", curto: "Mat. B" },
  "835": { nome: "Matemática Aplicada às Ciências Sociais", curto: "MACS" },
  "550": { nome: "Inglês", curto: "Inglês" },
  "517": { nome: "Francês", curto: "Francês" },
  "847": { nome: "Espanhol (continuação)", curto: "Espanhol" },
  "547": { nome: "Espanhol (iniciação)", curto: "Espanhol (in.)" },
  "501": { nome: "Alemão (iniciação)", curto: "Alemão" },
  "732": { nome: "Latim A", curto: "Latim A" },
  "734": { nome: "Literatura Portuguesa", curto: "Lit. Port." },
  "849": { nome: "Italiano (iniciação)", curto: "Italiano" },
  "848": { nome: "Mandarim (iniciação)", curto: "Mandarim" },
};

/** Ordem em que os exames aparecem nos editores. */
export const ORDEM_EXAMES: CodigoExame[] = [
  "639", "635", "702", "715", "712", "719", "714", "623", "723", "706", "708",
  "724", "735", "835", "550", "517", "847", "547", "501", "732", "734", "849", "848",
];

export const PROVAS: Record<string, { nome: string; exames: CodigoExame[] }> = {
  "01": { nome: "Alemão", exames: ["501"] },
  "02": { nome: "Biologia e Geologia", exames: ["702"] },
  "03": { nome: "Desenho", exames: ["706"] },
  "04": { nome: "Economia", exames: ["712"] },
  "05": { nome: "Espanhol", exames: ["547", "847"] },
  "06": { nome: "Filosofia", exames: ["714"] },
  "07": { nome: "Física e Química", exames: ["715"] },
  "08": { nome: "Francês", exames: ["517"] },
  "09": { nome: "Geografia", exames: ["719"] },
  "10": { nome: "Geometria Descritiva", exames: ["708"] },
  "11": { nome: "História", exames: ["623", "723"] },
  "12": { nome: "História da Cultura e das Artes", exames: ["724"] },
  "13": { nome: "Inglês", exames: ["550"] },
  "14": { nome: "Latim", exames: ["732"] },
  "15": { nome: "Literatura Portuguesa", exames: ["734"] },
  "16": { nome: "Matemática", exames: ["635", "735"] },
  "17": { nome: "Matemática Aplicada às Ciências Sociais", exames: ["635", "735", "835"] },
  "18": { nome: "Português", exames: ["639"] },
  "19": { nome: "Matemática A", exames: ["635"] },
  "20": { nome: "Mandarim", exames: ["848"] },
  "21": { nome: "Italiano", exames: ["849"] },
};

export type NotasExames = Record<CodigoExame, number>;

/** Melhor exame (código e pontos) que satisfaz uma prova de ingresso. */
export function exameParaProva(prova: string, exames: NotasExames): { exame: CodigoExame; pontos: number } | null {
  const p = PROVAS[prova];
  if (!p) return null;
  let melhor: { exame: CodigoExame; pontos: number } | null = null;
  for (const e of p.exames) {
    const v = exames[e];
    if (typeof v === "number" && !Number.isNaN(v) && (!melhor || v > melhor.pontos)) melhor = { exame: e, pontos: v };
  }
  return melhor;
}
