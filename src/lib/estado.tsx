"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { calcularMedia, melhoresExames, type NotasAnuais, type Regime, type ResultadoMedia } from "./calculo";
import { escolhasPadrao, type Curso, type Escolhas, type SlotId } from "./curriculo";
import type { NotasExames } from "./exames";

export interface EstadoAluno {
  v: 1;
  curso: Curso;
  regime: Regime;
  escolhas: Omit<Escolhas, "curso">;
  notas: Partial<Record<SlotId, NotasAnuais>>;
  exames: NotasExames;
  /** exames de disciplinas fora do plano (feitos como autoproposto, só para acesso) que o aluno juntou */
  extras: string[];
  /** exames escolhidos para contar na média; null = escolha automática */
  contam: SlotId[] | null;
  usarManual: boolean;
  mediaManual: string;
  favoritos: string[];
}

const CHAVE = "media-secundario:v1";

const INICIAL: EstadoAluno = {
  v: 1,
  curso: "CT",
  regime: "atual",
  escolhas: escolhasPadrao("CT"),
  notas: {},
  exames: {},
  extras: [],
  contam: null,
  usarManual: false,
  mediaManual: "",
  favoritos: [],
};

export function lerMediaManual(txt: string): number | null {
  const v = parseFloat(txt.replace(",", "."));
  return Number.isFinite(v) && v >= 0 && v <= 20 ? v : null;
}

interface Contexto {
  estado: EstadoAluno;
  carregado: boolean;
  atualizar: (f: (e: EstadoAluno) => EstadoAluno) => void;
  definirCurso: (c: Curso) => void;
  definirNota: (slot: SlotId, ano: number, v: number | null) => void;
  definirExame: (codigo: string, v: number | null) => void;
  alternarFavorito: (id: string) => void;
  limpar: () => void;
  resultado: ResultadoMedia;
  contamAuto: SlotId[];
  /** média para a candidatura, em pontos (0–200), ou null */
  S: number | null;
  temExames: boolean;
}

const Ctx = createContext<Contexto | null>(null);

export function EstadoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoAluno>(INICIAL);
  const [carregado, setCarregado] = useState(false);
  const primeira = useRef(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CHAVE);
      if (raw) {
        const e = JSON.parse(raw) as EstadoAluno;
        if (e && e.v === 1) setEstado({ ...INICIAL, ...e, escolhas: { ...escolhasPadrao(e.curso ?? "CT"), ...e.escolhas } });
      }
    } catch {
      /* armazenamento indisponível: continua com o estado inicial */
    }
    setCarregado(true);
  }, []);

  useEffect(() => {
    if (!carregado) return;
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch {
      /* ignorar */
    }
  }, [estado, carregado]);

  const atualizar = useCallback((f: (e: EstadoAluno) => EstadoAluno) => setEstado((e) => f(e)), []);

  const definirCurso = useCallback(
    (c: Curso) =>
      setEstado((e) =>
        e.curso === c ? e : { ...e, curso: c, escolhas: { ...escolhasPadrao(c), le: e.escolhas.le ?? "ing" }, contam: null },
      ),
    [],
  );

  const definirNota = useCallback((slot: SlotId, ano: number, v: number | null) => {
    setEstado((e) => {
      const atual = [...(e.notas[slot] ?? [null, null, null])];
      atual[ano - 10] = v;
      return { ...e, notas: { ...e.notas, [slot]: atual } };
    });
  }, []);

  const definirExame = useCallback((codigo: string, v: number | null) => {
    setEstado((e) => {
      const exames = { ...e.exames };
      if (v === null) delete exames[codigo];
      else exames[codigo] = v;
      return { ...e, exames };
    });
  }, []);

  const alternarFavorito = useCallback((id: string) => {
    setEstado((e) => ({
      ...e,
      favoritos: e.favoritos.includes(id) ? e.favoritos.filter((f) => f !== id) : [...e.favoritos, id],
    }));
  }, []);

  /** Apaga tudo o que está guardado neste dispositivo (notas, exames, escolhas, média manual e favoritos). */
  const limpar = useCallback(() => setEstado({ ...INICIAL, escolhas: escolhasPadrao(INICIAL.curso) }), []);

  const escolhas: Escolhas = useMemo(() => ({ curso: estado.curso, ...estado.escolhas }), [estado.curso, estado.escolhas]);

  const contamAuto = useMemo(
    () => melhoresExames(escolhas, estado.notas, estado.exames, estado.regime),
    [escolhas, estado.notas, estado.exames, estado.regime],
  );

  const resultado = useMemo(
    () => calcularMedia(escolhas, estado.notas, estado.exames, estado.regime, estado.contam ?? contamAuto),
    [escolhas, estado.notas, estado.exames, estado.regime, estado.contam, contamAuto],
  );

  const S = useMemo(() => {
    if (estado.usarManual) {
      const m = lerMediaManual(estado.mediaManual);
      return m === null ? null : Math.floor(m * 10 + 1e-9);
    }
    return resultado.acesso;
  }, [estado.usarManual, estado.mediaManual, resultado.acesso]);

  const valor: Contexto = {
    estado,
    carregado,
    atualizar,
    definirCurso,
    definirNota,
    definirExame,
    alternarFavorito,
    limpar,
    resultado,
    contamAuto,
    S,
    temExames: Object.keys(estado.exames).length > 0,
  };

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAluno() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAluno fora do EstadoProvider");
  return c;
}
