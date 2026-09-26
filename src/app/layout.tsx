import type { Metadata, Viewport } from "next";
import { Antic, JetBrains_Mono } from "next/font/google";
import { Cabecalho, Rodape } from "@/components/moldura";
import { EstadoProvider } from "@/lib/estado";
import "./globals.css";

const antic = Antic({ weight: "400", subsets: ["latin"], variable: "--font-antic", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Média — calculadora do secundário e acesso ao superior",
    template: "%s · Média",
  },
  description:
    "Calcula a tua média do secundário com as regras de 2026, descobre a tua nota de candidatura em cada curso e a melhor combinação de exames.",
  applicationName: "Média",
  openGraph: {
    title: "Média — calculadora do secundário e acesso ao superior",
    description: "Média do secundário, nota de candidatura e melhor combinação de exames, com os dados oficiais da DGES.",
    locale: "pt_PT",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f7f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

const scriptTema = `(function(){try{var t=localStorage.getItem('tema');var d=t?t==='escuro':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT" className={`${antic.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body className="min-h-dvh">
        <EstadoProvider>
          <div className="flex min-h-dvh flex-col">
            <Cabecalho />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6">{children}</main>
            <Rodape />
          </div>
        </EstadoProvider>
      </body>
    </html>
  );
}
