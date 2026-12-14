import { ApagarTudo, BarraMovel, OutrosExames, PainelCurso, QuantoPreciso, Resultado, TabelaDisciplinas } from "@/components/media";

export default function PaginaMedia() {
  return (
    <div className="pb-16 lg:pb-0">
      <div className="mb-6 max-w-2xl">
        <div className="mb-4">
          <ApagarTudo />
        </div>
        <h1 className="font-serif text-3xl leading-tight tracking-tight sm:text-4xl">Calcula a tua média do secundário</h1>
        <p className="mt-2 text-muted-foreground">
          Com as regras em vigor: trienais valem o triplo das anuais, os exames contam 25% e a média para a candidatura é cortada às
          décimas. Depois vê a que cursos podes concorrer.
        </p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
          <PainelCurso />
          <TabelaDisciplinas />
          <OutrosExames />
          <QuantoPreciso />
        </div>
        <div className="lg:sticky lg:top-20">
          <Resultado />
        </div>
      </div>
      <BarraMovel />
    </div>
  );
}
