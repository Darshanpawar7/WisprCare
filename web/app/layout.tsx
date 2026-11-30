import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Mukta } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const serif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const mukta = Mukta({ variable: "--font-mukta", subsets: ["devanagari"], weight: ["400", "500", "600"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "WisprCare: a voice shield for elders",
  description: "Warns elders about scam calls in their own language, and keeps their family in the loop.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${geist.variable} ${mukta.variable} ${mono.variable} antialiased`}>
      <body className="font-sans">
        <TooltipProvider>
          {children}
        </TooltipProvider>
      </body>
    </html>
  );
}
