const f1 = new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f0 = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 0 });

export const um = (x: number) => f1.format(x);
export const dois = (x: number) => f2.format(x);
export const inteiro = (x: number) => f0.format(x);

/** Média truncada a 2 casas (para mostrar sem arredondar para cima). */
export const duasTrunc = (x: number) => f2.format(Math.floor(x * 100 + 1e-9) / 100);

export const pct = (x: number) => `${Number.isInteger(x) ? x : x.toFixed(1).replace(".", ",")}%`;

export function sinal(x: number) {
  return (x > 0 ? "+" : x < 0 ? "−" : "") + um(Math.abs(x));
}
