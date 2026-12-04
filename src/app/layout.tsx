import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/shared/layout/AppShell";
import { PendingStoreProvider } from "@/components/shared/providers/PendingStoreProvider";
import { ThemeProvider } from "@/components/shared/providers/ThemeProvider";
import { THEME_BOOTSTRAP_SCRIPT } from "@/lib/themes";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "SSC · Sistema de Seguimiento Clínico",
    template: "%s | SSC",
  },
  description:
    "Sistema de Seguimiento Clínico (SSC) para control de pendientes de pacientes, comunicación con familiares y reportes médicos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      data-theme="clinical-blue"
      data-mode="light"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="bg-background text-foreground min-h-full">
        <ThemeProvider>
          <PendingStoreProvider>
            <AppShell>{children}</AppShell>
          </PendingStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
