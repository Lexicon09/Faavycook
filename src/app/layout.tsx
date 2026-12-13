import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Favycook's — Fresh Cooked Meals & Delivery",
  description:
    "Order freshly cooked dishes and extras from Favycook's with fast online payment and delivery.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col bg-[#FFFFFF] text-[#2B140E] font-sans">
        {children}
      </body>
    </html>
  );
}
