import type { Metadata } from "next";
import { EditorExames, Planeador } from "@/components/exames";
import { Card, CardHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Exames",
  description: "Regista os teus exames nacionais e descobre que exame te abre mais cursos.",
};

export default function PaginaExames() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className="max-w-2xl">
        <h1 className="font-serif text-3xl leading-tight tracking-tight sm:text-4xl">Exames nacionais</h1>
        <p className="mt-2 text-muted-foreground">
          As notas dos exames (0–200) servem para duas coisas: 25% da nota da disciplina, nos 3 exames que escolhes, e provas de
          ingresso. Os exames valem como provas no ano em que os fazes e nos 4 seguintes.
        </p>
      </div>
      <Card>
        <CardHeader titulo="As tuas notas" descricao="Usa a melhor nota que tiveres em cada exame (1.ª fase, 2.ª fase ou anos anteriores)." />
        <div className="px-5 py-4">
          <EditorExames />
        </div>
      </Card>
      <Planeador />
    </div>
  );
}
