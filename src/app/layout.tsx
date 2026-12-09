import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { SimulationProvider } from "@/context/SimulationContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "MedPulse AI — Medicine Supply Intelligence Platform",
  description:
    "AI-powered medicine supply intelligence platform for predictive stockout detection, expiry prevention, smart redistribution, and procurement planning.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-50 text-slate-900">
        <SimulationProvider>
          <AppShell>{children}</AppShell>
        </SimulationProvider>
      </body>
    </html>
  );
}
