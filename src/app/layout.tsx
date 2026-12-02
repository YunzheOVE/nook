import type { Metadata, Viewport } from "next";
import { Alegreya, Alegreya_Sans } from "next/font/google";
import "./nook.css";

const display = Alegreya({ variable: "--font-alegreya", subsets: ["latin"], weight: ["500", "700"] });
const body = Alegreya_Sans({ variable: "--font-alegreya-sans", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: "Nook",
  description: "A cozy study timer. The room keeps time as you focus.",
};

export const viewport: Viewport = { themeColor: "#1f2547", interactiveWidget: "resizes-visual" };

// The Snow Cabin linocut world (PLAN §1). Since the switch-over (M11) this is the only layout.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
