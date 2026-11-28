import type { Metadata, Viewport } from "next";
import { Nunito, Young_Serif } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";
import "./ui.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const youngSerif = Young_Serif({ variable: "--font-young-serif", subsets: ["latin"], weight: "400" });

const THEME_SCRIPT = `try{var t=JSON.parse(localStorage.getItem("ws.settings")||"{}").theme;if(/^(night|dusk|morning)$/.test(t))document.documentElement.dataset.theme=t}catch(e){}`;

export const metadata: Metadata = {
  title: "Window Seat",
  description: "A cozy study timer. The candle on your desk burns down as you focus.",
};

export const viewport: Viewport = {
  themeColor: "#1a2147",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="night"
      suppressHydrationWarning
      className={`${nunito.variable} ${youngSerif.variable} h-full antialiased`}
    >
      <head>
        {/* Apply the saved theme before first paint so the room doesn't flash night first. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
