import type { Metadata, Viewport } from "next";
import { Barlow, Chakra_Petch } from "next/font/google";
import { SessionProvider } from "@/components/session";
import { THEME_KEY } from "@/lib/look";
import "./globals.css";

const display = Chakra_Petch({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-chakra" });
const body = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-barlow" });

export const metadata: Metadata = {
  title: "FitQuest",
  description: "Real-life fitness quests that level up your hero.",
  applicationName: "FitQuest",
  appleWebApp: { capable: true, title: "FitQuest", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#04070f", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable}`}>
      <body>
        {/* Before anything shows, so the app never flashes in the wrong colours. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("${THEME_KEY}");if(t)document.documentElement.dataset.theme=t}catch(e){}` }} />
        <div aria-hidden className="top-rail" />
        <SessionProvider>
          <main className="mx-auto w-full max-w-xl px-4 pt-[calc(1.75rem+env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
            {children}
          </main>
        </SessionProvider>
      </body>
    </html>
  );
}
