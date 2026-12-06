import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartContext";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-bricolage",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
});

export const metadata = {
  title: "Nibag",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${bricolage.variable} ${inter.variable}`}>
      <body className="font-[family-name:var(--font-inter)] antialiased bg-white text-[#0F3D2E]">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}