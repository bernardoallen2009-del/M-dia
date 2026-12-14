"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icone, cx } from "./ui";

const LINKS = [
  { href: "/", texto: "Média" },
  { href: "/cursos", texto: "Cursos" },
  { href: "/exames", texto: "Exames" },
  { href: "/regras", texto: "Regras" },
];

function AlternarTema() {
  const [escuro, setEscuro] = useState<boolean | null>(null);
  useEffect(() => setEscuro(document.documentElement.classList.contains("dark")), []);
  return (
    <button
      type="button"
      aria-label={escuro ? "Mudar para tema claro" : "Mudar para tema escuro"}
      onClick={() => {
        const novo = !document.documentElement.classList.contains("dark");
        document.documentElement.classList.toggle("dark", novo);
        try {
          localStorage.setItem("tema", novo ? "escuro" : "claro");
        } catch {
          /* ignorar */
        }
        setEscuro(novo);
      }}
      className="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
    >
      {escuro ? <Icone.Sol /> : <Icone.Lua />}
    </button>
  );
}

export function Cabecalho() {
  const caminho = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Link href="/" aria-label="Média — início" className="flex shrink-0 items-baseline gap-1.5 font-serif text-xl tracking-tight">
          <span className="grid size-6 translate-y-0.5 place-items-center rounded-sm bg-primary font-mono text-xs text-primary-foreground">
            μ
          </span>
          <span className="hidden sm:inline">média</span>
        </Link>
        <nav className="-mx-1 flex min-w-0 flex-1 gap-0.5 overflow-x-auto px-1 [scrollbar-width:none]" aria-label="Principal">
          {LINKS.map((l) => {
            const ativo = l.href === "/" ? caminho === "/" : caminho.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={ativo ? "page" : undefined}
                className={cx(
                  "shrink-0 rounded-md px-2 py-1.5 text-sm transition-colors sm:px-2.5",
                  ativo ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {l.texto}
              </Link>
            );
          })}
        </nav>
        <AlternarTema />
      </div>
    </header>
  );
}

export function Rodape() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground sm:px-6">
        <p>
          Ferramenta independente e não oficial. Dados de cursos: Guia da Candidatura 2026 e resultados das três fases de 2026.
          Confirma sempre no site oficial,{" "}
          <a className="underline underline-offset-2 hover:text-foreground" href="https://iesuperior.pt/acesso/" target="_blank" rel="noreferrer">
            iesuperior.pt
          </a>{" "}
          (antiga DGES).
        </p>
        <p>As tuas notas ficam guardadas apenas neste dispositivo.</p>
      </div>
    </footer>
  );
}
