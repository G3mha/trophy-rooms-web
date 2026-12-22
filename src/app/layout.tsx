import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth";
import { ApolloWrapper } from "@/lib/apollo-wrapper";
import { AdminModeProvider } from "@/contexts/AdminModeContext";
import { Header } from "@/components/Header";
import { SharedAccountBanner } from "@/components/SharedAccountBanner";
import { SuspensionBanner } from "@/components/SuspensionBanner";
import { Footer } from "@/components/Footer";
import { AdminFloatingToolbar } from "@/components/AdminFloatingToolbar";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";
import { Hanken_Grotesk, Archivo } from "next/font/google";
import { cn } from "@/lib/utils";

const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "Trophy Rooms",
  description:
    "Track the games you play and the copies you own, log your play time, and mark trophies as you earn them.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en" className={cn("font-sans", hanken.variable, archivo.variable)}>
      <body style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <AuthProvider>
          <ApolloWrapper>
            <AdminModeProvider>
              <Header />
              <SuspensionBanner />
              <SharedAccountBanner />
              <main style={{ flex: 1 }}>{children}</main>
              <AdminFloatingToolbar />
              <Footer />
              <Toaster position="bottom-right" />
            </AdminModeProvider>
          </ApolloWrapper>
        </AuthProvider>
      </body>
    </html>
  );
}
