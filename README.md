# Média

Calculadora da média do secundário e da nota de candidatura ao ensino superior (Portugal, regras de 2026).

- **Média** — média ponderada (trienais ×3, bienais ×2, anuais ×1), exames a 25% com escolha automática dos 2 exames que dão a melhor média, média para a candidatura cortada às décimas.
- **Cursos** — 1704 pares instituição/curso (público e privado). Para cada um calcula a nota de candidatura com o conjunto de provas mais favorável e compara com o último colocado da 1.ª fase de 2026; mostra também a 2.ª e a 3.ª fase.
- **Exames** — registo das notas de exame e simulação de que exame abre mais cursos.
- **Regras** — explicação das regras com as fontes legais.

Tudo corre no browser; as notas ficam no `localStorage` do aluno.

## Desenvolvimento

```bash
npm install
npm run dev
```

## Deploy no Vercel

O projeto é um Next.js standard, sem variáveis de ambiente. Duas opções:

1. Pôr o código num repositório GitHub e importá-lo em [vercel.com/new](https://vercel.com/new) (o Vercel deteta o Next.js sozinho).
2. Ou, na pasta do projeto: `npx vercel` (e `npx vercel --prod` para produção).

## Atualizar os dados

Os cursos estão em `public/data/cursos.json`, gerado a partir do Guia da Candidatura da DGES e dos resultados das três fases do concurso nacional.

```bash
pip install xlrd
npm run dados              # guia + resultados (uma vez por ano, quando sai o guia)
npm run dados:resultados   # só os resultados (depois de cada fase: agosto, setembro, outubro)
```

Muda `--ano` no `package.json` quando mudar o ano. O script guarda as páginas do guia em `.cache/dges` para não repetir pedidos; os resultados são sempre descarregados de novo.

Em 2026 a DGES passou a IES (iesuperior.pt) e retirou do site os ficheiros de resultados (`dges.gov.pt/coloc/...`). O script tenta, por esta ordem: o ficheiro oficial, a cópia no Internet Archive e as tabelas de universidade.pt. Para 2026 a 1.ª fase veio do ficheiro oficial arquivado e a 2.ª e 3.ª do universidade.pt (iguais aos oficiais na 1.ª fase e à lista do Público na 2.ª).

## Regras implementadas

- CIF = média das notas anuais, arredondada às unidades; exame convertido para valores arredondando às unidades.
- CFD = (7,5 × CIF + 2,5 × CE) / 10 nos 3 exames (Português + 2) — Portaria 226-A/2018 na redação da Portaria 278/2023.
- Média = Σ(peso × CFD) / Σ pesos; diploma arredondado às unidades; candidatura cortada às décimas × 10 (Portaria 219/2026/1, art. 36.º).
- Nota de candidatura = média × peso + Σ prova × peso, arredondada às décimas (Portaria 219/2026/1, art. 35.º); limites do DL 296-A/98, art. 26.º (red. DL 64-A/2023) e 1–3 provas (DL 56/2026).
- Regimes anteriores: 2024/25 (exames a 30%, média simples) e 2019/20–2023/24 (exames não contam).
