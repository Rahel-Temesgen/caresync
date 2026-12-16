import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "../components/theme-provider";
import { LanguageProvider } from "../components/language-provider";

export const metadata: Metadata = { title: "CareSync · School platform", description: "One connected school platform for students, parents, teachers, and administrators." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body><ThemeProvider><LanguageProvider>{children}</LanguageProvider></ThemeProvider></body></html>;
}
