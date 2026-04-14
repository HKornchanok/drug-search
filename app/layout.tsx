import type { Metadata } from "next";
import { Inter, Source_Code_Pro } from "next/font/google";
import "./globals.css";
import { LocaleProvider } from "@/lib/locale-context";
import { Nav } from "@/components/nav";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Thai FDA Drug Search",
  description: "Search Thai FDA registered drugs",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${sourceCodePro.variable} h-full antialiased light`}
      style={{ colorScheme: "light" }}
    >
      <body className="min-h-full flex flex-col">
        <LocaleProvider>
          <main className="flex-1">
            <div className="mx-auto max-w-[680px] px-4 py-6 sm:px-5 sm:py-16">
              <Nav />
              {children}
            </div>
          </main>
        </LocaleProvider>
      </body>
    </html>
  );
}
