import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { StudioAtmosphere } from "@/components/layout/StudioAtmosphere";
import { UiProvider } from "@/components/layout/UiProvider";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { StoreProvider } from "@/store/StoreProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mansión Instrumental",
  description:
    "Instrumentos musicales y equipos de audio con calidad de primera y compra ultrarrápida.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${jetBrainsMono.variable} ${spaceGrotesk.variable}`}
    >
      <body className="flex min-h-dvh flex-col bg-bg text-text antialiased">
        <StudioAtmosphere />
        <div className="relative z-10 flex flex-1 flex-col">
          <StoreProvider>
            <ToastProvider>
              <UiProvider>
                <a
                  href="#contenido"
                  className="fixed left-4 top-4 z-modal -translate-y-24 rounded-md bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground shadow-pop transition-transform duration-fast ease-standard focus:translate-y-0 focus-visible:translate-y-0"
                >
                  Saltar al contenido
                </a>
                {children}
              </UiProvider>
            </ToastProvider>
          </StoreProvider>
        </div>
      </body>
    </html>
  );
}
