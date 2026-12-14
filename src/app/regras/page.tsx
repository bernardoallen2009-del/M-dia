import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Regras",
  description: "As regras oficiais de cálculo da média do secundário e da nota de candidatura ao ensino superior em 2026.",
};

function Seccao({ n, titulo, children }: { n: string; titulo: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-border py-8 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8">
      <div>
        <p className="font-mono text-xs text-muted-foreground">{n}</p>
        <h2 className="font-serif text-xl leading-tight">{titulo}</h2>
      </div>
      <div className="grid gap-3 text-[0.95rem] leading-relaxed">{children}</div>
    </section>
  );
}

function Formula({ children }: { children: ReactNode }) {
  return (
    <pre className="overflow-x-auto rounded-md border border-border bg-card px-4 py-3 font-mono text-[0.8rem] leading-relaxed">
      {children}
    </pre>
  );
}

const FONTES = [
  ["Portaria n.º 278/2023 (exames a 25%, média ponderada)", "https://files.diariodarepublica.pt/1s/2023/09/17500/0000400007.pdf"],
  ["Portaria n.º 226-A/2018 (cursos científico-humanísticos)", "https://afc.dge.mec.pt/docs/Legisla%C3%A7%C3%A3o/portaria_226-A_2018_7_agosto.pdf"],
  ["Despacho Normativo n.º 3/2026 (regulamento de exames)", "https://www.dge.mec.pt/sites/default/files/JNE/despacho_3_2026_de_23_de_fev_2026_regulamento.pdf"],
  ["Decreto-Lei n.º 64-A/2023 (pesos da nota de candidatura)", "https://files.diariodarepublica.pt/1s/2023/07/14702/0000200039.pdf"],
  ["Decreto-Lei n.º 56/2026 (1 a 3 provas de ingresso)", "https://files.diariodarepublica.pt/1s/2026/02/03200/0015500157.pdf"],
  ["Portaria n.º 219/2026/1 (Regulamento do Concurso Nacional 2026)", "https://files.diariodarepublica.pt/1s/2026/05/09100/0003600065.pdf"],
  ["Guia Geral de Exames 2026 (DGES)", "https://www.dges.gov.pt/guias/pdfs/GuiaGeralExames2026.pdf"],
  ["Resultados da 2.ª fase de 2026 (universidade.pt)", "https://universidade.pt/colocacoes/2026/2a-fase/"],
  ["Resultados da 3.ª fase de 2026 (universidade.pt)", "https://universidade.pt/colocacoes/2026/3a-fase/"],
] as const;

export default function PaginaRegras() {
  return (
    <article className="max-w-4xl">
      <h1 className="font-serif text-3xl leading-tight tracking-tight sm:text-4xl">Como se calcula tudo</h1>
      <p className="mt-2 max-w-2xl pb-6 text-muted-foreground">
        As regras mudaram três vezes desde 2023. Aqui está o que vale para quem acaba o secundário a partir de 2025/26 e se candidata
        em 2026 ou depois — é exatamente o que a calculadora faz.
      </p>

      <Seccao n="01" titulo="Nota de cada disciplina">
        <p>
          Em cada ano recebes uma nota de 0 a 20. A <strong className="font-normal">classificação interna final (CIF)</strong> é a média
          dessas notas, arredondada às unidades.
        </p>
        <p>
          Em três disciplinas o exame nacional pesa 25%: <strong className="font-normal">Português</strong>, sempre, e mais duas à tua
          escolha entre a trienal da formação específica, as bienais da específica e Filosofia (pelo menos uma tem de ser da
          específica). O exame (0–200 pontos) passa a valores arredondando às unidades: 145 → 15.
        </p>
        <Formula>CFD = (7,5 × CIF + 2,5 × Exame) ÷ 10     → arredondada às unidades</Formula>
        <p className="text-sm text-muted-foreground">
          Para ires a exame como interno precisas de CIF ≥ 10 e pelo menos 8 no último ano. Sem isso fazes o exame como autoproposto e a
          nota final é a do exame. Os outros exames que fizeres só como prova de ingresso não mexem na nota da disciplina.
        </p>
      </Seccao>

      <Seccao n="02" titulo="Média do secundário">
        <p>
          Já não é uma média simples: cada disciplina pesa tantas vezes quantos anos durou. Num plano normal (3 trienais, 4 bienais e 2
          anuais) cada trienal vale 15,8%, cada bienal 10,5% e cada anual 5,3%. Educação Física conta como trienal; Educação Moral e
          Religiosa e Cidadania não contam.
        </p>
        <Formula>{"Média = (3 × Σ trienais + 2 × Σ bienais + 1 × Σ anuais)\n        ÷ (3 × n.º trienais + 2 × n.º bienais + n.º anuais)"}</Formula>
        <p className="text-sm text-muted-foreground">
          No diploma aparece arredondada às unidades. Para a candidatura é cortada às décimas, sem arredondar, e multiplicada por 10:
          17,46 → 17,4 → 174 pontos. Quem acabou em 2024/25 teve exames a 30% e média simples; entre 2019/20 e 2023/24 os exames não
          contaram para a média.
        </p>
      </Seccao>

      <Seccao n="03" titulo="Nota de candidatura">
        <p>Cada curso fixa a sua fórmula, dentro dos limites da lei:</p>
        <ul className="grid list-disc gap-1 pl-5">
          <li>média do secundário: pelo menos 40%;</li>
          <li>provas de ingresso: pelo menos 45% e nunca menos do que a média (a média pesa no máximo 50%);</li>
          <li>pré-requisitos, quando existem: no máximo 15%;</li>
          <li>com 2 ou 3 provas, cada uma pesa entre 15% e 30%; sem pesos publicados, dividem-se por igual;</li>
          <li>desde 2026 cada curso pode pedir 1 a 3 provas, com até 6 conjuntos alternativos.</li>
        </ul>
        <Formula>{"Nota = Média × peso + Prova 1 × peso + Prova 2 × peso …\n       (escala 0–200, arredondada às décimas)"}</Formula>
        <p className="text-sm text-muted-foreground">
          Exemplo (Economia na Nova SBE): 50% média + Matemática A 30% + Economia 20%, ou 50% média + Matemática A 50%. Com média
          170, Matemática A 172 e Economia 181: 85 + 51,6 + 36,2 = 172,8. As provas entram em pontos sem conversão; cada uma tem de
          ter pelo menos 95 (ou o mínimo do curso) e os exames valem no ano em que os fazes e nos 4 seguintes.
        </p>
      </Seccao>

      <Seccao n="04" titulo="Melhorias">
        <p>
          Podes repetir um exame na 2.ª fase do ano em que acabaste a disciplina (só conta para a 2.ª fase de candidatura) ou em
          qualquer fase do ano seguinte. A nova nota só conta se for mais alta. Mais tarde, podes fazer exames só para efeitos de
          acesso — contam apenas para a média de candidatura. O mesmo vale para exames de disciplinas que não tiveste na
          escola (por exemplo Economia A num curso de Ciências): vais a esses exames como autoproposto e contam só como provas de
          ingresso.
        </p>
      </Seccao>

      <Seccao n="05" titulo="Sobre os dados">
        <p>
          Provas de ingresso, pesos, mínimos e vagas vêm do Guia da Candidatura 2026 da DGES. A nota do último colocado vem das
          estatísticas de 2023–2025 e das três fases de 2026: a 1.ª fase do ficheiro oficial da DGES; a 2.ª e a 3.ª fase do
          universidade.pt, porque a DGES (agora IES) retirou os ficheiros do site — conferimos que coincidem com os oficiais na
          1.ª fase e com a lista do Público na 2.ª. “Entravas” compara a tua nota com o último colocado da 1.ª fase pelo
          contingente geral — não é garantia para o ano seguinte.
        </p>
        <ul className="grid gap-1.5 text-sm">
          {FONTES.map(([t, u]) => (
            <li key={u}>
              <a href={u} target="_blank" rel="noreferrer" className="underline decoration-border underline-offset-4 hover:decoration-foreground">
                {t}
              </a>
            </li>
          ))}
        </ul>
      </Seccao>
    </article>
  );
}
