"use client";

import { useEffect, useId, useState, type ButtonHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cx("min-w-0 rounded-lg border border-border bg-card text-card-foreground shadow-xs", className)}>
      {children}
    </section>
  );
}

export function CardHeader({ titulo, descricao, acao }: { titulo: ReactNode; descricao?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
      <div className="min-w-0">
        <h2 className="font-serif text-lg leading-tight">{titulo}</h2>
        {descricao && <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}

type Variante = "primario" | "secundario" | "fantasma";

export function Botao({
  variante = "secundario",
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type="button"
      {...p}
      className={cx(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-3.5 text-sm transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50",
        variante === "primario" && "bg-primary text-primary-foreground hover:bg-primary/90",
        variante === "secundario" && "border border-border bg-card hover:bg-muted",
        variante === "fantasma" && "hover:bg-muted",
        className,
      )}
    />
  );
}

export function CampoNumero({
  value,
  onChange,
  min = 0,
  max = 20,
  decimal = false,
  placeholder,
  rotulo,
  className,
  destaque,
  autoFocus,
}: {
  value: number | null | undefined;
  onChange: (v: number | null) => void;
  min?: number;
  max?: number;
  decimal?: boolean;
  placeholder?: string;
  rotulo: string;
  className?: string;
  destaque?: boolean;
  autoFocus?: boolean;
}) {
  const fmt = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(v).replace(".", ","));
  const [txt, setTxt] = useState(fmt(value));
  useEffect(() => {
    // só sincroniza quando o valor mudou por fora (não enquanto se escreve "17,")
    setTxt((t) => {
      const atual = parseFloat(t.replace(",", "."));
      if (value === null || value === undefined) return Number.isFinite(atual) ? "" : t;
      return atual === value ? t : fmt(value);
    });
  }, [value]);
  const n = parseFloat(txt.replace(",", "."));
  const invalido = txt !== "" && (!Number.isFinite(n) || n < min || n > max);
  return (
    <input
      type="text"
      inputMode={decimal ? "decimal" : "numeric"}
      aria-label={rotulo}
      title={rotulo}
      autoFocus={autoFocus}
      placeholder={placeholder}
      value={txt}
      aria-invalid={invalido || undefined}
      onChange={(ev) => {
        const t = decimal ? ev.target.value.replace(/[^0-9.,]/g, "").slice(0, 5) : ev.target.value.replace(/\D/g, "").slice(0, 3);
        setTxt(t);
        if (t === "") return onChange(null);
        const v = parseFloat(t.replace(",", "."));
        if (Number.isFinite(v) && v >= min && v <= max) onChange(v);
      }}
      onBlur={() => invalido && setTxt(fmt(value))}
      className={cx(
        "h-9 w-full min-w-0 rounded-md border bg-input px-2 text-center font-mono text-sm tabular transition-colors",
        "placeholder:text-muted-foreground/60 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25",
        invalido ? "border-destructive text-destructive" : destaque ? "border-primary/60" : "border-border",
        className,
      )}
    />
  );
}

export function Selecao({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cx("relative", className)}>
      <select
        {...p}
        className="h-9 w-full cursor-pointer appearance-none rounded-md border border-border bg-input py-0 pl-3 pr-8 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25"
      >
        {children}
      </select>
      <Icone.Chevron className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}

export function Interruptor({
  ligado,
  onChange,
  children,
  className,
}: {
  ligado: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className={cx("inline-flex cursor-pointer select-none items-center gap-2.5 text-sm", className)}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={ligado}
        onClick={() => onChange(!ligado)}
        className={cx(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          ligado ? "bg-primary" : "bg-muted ring-1 ring-inset ring-border",
        )}
      >
        <span
          className={cx(
            "absolute left-0 top-0.5 size-4 rounded-full bg-card shadow-sm transition-transform",
            ligado ? "translate-x-[1.1rem]" : "translate-x-0.5",
          )}
        />
      </button>
      <span>{children}</span>
    </label>
  );
}

export function Segmentado<T extends string>({
  opcoes,
  valor,
  onChange,
  rotulo,
  className,
}: {
  opcoes: { valor: T; texto: ReactNode }[];
  valor: T;
  onChange: (v: T) => void;
  rotulo: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={rotulo} className={cx("grid gap-1 rounded-md bg-muted p-1", className ?? "auto-cols-fr grid-flow-col")}>
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={valor === o.valor}
          onClick={() => onChange(o.valor)}
          className={cx(
            "h-8 truncate rounded-sm px-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            valor === o.valor ? "bg-card shadow-xs dark:ring-1 dark:ring-border" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}

export function Etiqueta({
  children,
  tom = "neutro",
  className,
}: {
  children: ReactNode;
  tom?: "neutro" | "ok" | "aviso" | "erro" | "primario";
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-1.5 py-0.5 text-xs",
        tom === "neutro" && "bg-muted text-muted-foreground",
        tom === "ok" && "bg-ok/15 text-ok",
        tom === "aviso" && "bg-warn/15 text-warn",
        tom === "erro" && "bg-destructive/10 text-destructive",
        tom === "primario" && "bg-accent/60 text-accent-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

type P = { className?: string };
const svg = (d: ReactNode, className?: string) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    className={cx("size-4 shrink-0", className)}
  >
    {d}
  </svg>
);

export const Icone = {
  Chevron: ({ className }: P) => svg(<path d="m6 9 6 6 6-6" />, className),
  Seta: ({ className }: P) => svg(<path d="M5 12h14M13 6l6 6-6 6" />, className),
  Lupa: ({ className }: P) => svg(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>, className),
  Estrela: ({ className, cheia }: P & { cheia?: boolean }) => (
    <svg viewBox="0 0 24 24" aria-hidden className={cx("size-4 shrink-0", className)} fill={cheia ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round">
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" />
    </svg>
  ),
  Sol: ({ className }: P) =>
    svg(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>, className),
  Lua: ({ className }: P) => svg(<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />, className),
  Info: ({ className }: P) => svg(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>, className),
  Externo: ({ className }: P) => svg(<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />, className),
  Fechar: ({ className }: P) => svg(<path d="M6 6l12 12M18 6 6 18" />, className),
  Lixo: ({ className }: P) => svg(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" />, className),
};
