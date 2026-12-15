import type { Metadata } from "next";
import localFont from "next/font/local";
import "@/styles/globals.css";
const poppins = localFont({
  src: [
    { path: "../../public/fonts/poppins-400.ttf", weight: "400" },
    { path: "../../public/fonts/poppins-500.ttf", weight: "500" },
    { path: "../../public/fonts/poppins-600.ttf", weight: "600" },
    { path: "../../public/fonts/poppins-700.ttf", weight: "700" },
  ],
  variable: "--font-body",
  display: "swap",
});
export const metadata: Metadata = {
  title: "Clarideias Digital | Gestão",
  description: "Gestão de revendas Clarideias Digital",
  robots: { index: false, follow: false },
  icons: { icon: "/brands/clarideias.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={poppins.variable}>{children}</body>
    </html>
  );
}
