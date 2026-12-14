"use client";

import { useEffect, useState } from "react";
import type { CursoDGES } from "./calculo";

export interface DadosCursos {
  ano: number;
  gerado: string;
  /** fases do concurso já com resultados e de onde vieram */
  resultados?: { ano: number; fases: number[]; fontes: Record<string, string> };
  cursos: CursoDGES[];
}

let cache: Promise<DadosCursos> | null = null;

function carregar(): Promise<DadosCursos> {
  if (!cache) {
    cache = fetch("/data/cursos.json").then((r) => {
      if (!r.ok) throw new Error("Não foi possível carregar os cursos");
      return r.json();
    });
    cache.catch(() => (cache = null));
  }
  return cache;
}

export function useCursos() {
  const [dados, setDados] = useState<DadosCursos | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    carregar()
      .then((d) => vivo && setDados(d))
      .catch((e: Error) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, []);
  return { dados, erro };
}

/** Normaliza texto para pesquisa (sem acentos, minúsculas). */
export function normalizar(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}
