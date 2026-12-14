import type { Metadata } from "next";
import { ListaCursos, ResumoAluno } from "@/components/cursos";

export const metadata: Metadata = {
  title: "Onde posso entrar",
  description: "A tua nota de candidatura em cada curso, a melhor combinação de provas e a comparação com o último colocado.",
};

export default function PaginaCursos() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className="max-w-2xl">
        <h1 className="font-serif text-3xl leading-tight tracking-tight sm:text-4xl">Onde posso entrar?</h1>
        <p className="mt-2 text-muted-foreground">
          Para cada curso calculamos a tua nota de candidatura com o conjunto de provas que te é mais favorável e comparamos com o
          último colocado da 1.ª fase de 2026. Ao abrir um curso vês também a 2.ª e a 3.ª fase.
        </p>
      </div>
      <ResumoAluno />
      <ListaCursos />
    </div>
  );
}
