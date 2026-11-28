import type { Metadata, Viewport } from "next";
import { Nunito, Young_Serif } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";
import "./ui.css";
import "./panels.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const youngSerif = Young_Serif({ variable: "--font-young-serif", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Nook",
  description: "A cozy study timer. Pick a room, and watch it change as you focus.",
};

export const viewport: Viewport = {
  themeColor: "#10132a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} ${youngSerif.variable} h-full antialiased`}>
      <body className="min-h-full">
        <TooltipProvider>{children}</TooltipProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
