"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const navItems = [
  { href: "/admin", label: "Управление" },
  { href: "/", label: "Главная" },
  { href: "/cases", label: "Кейсы" },
  { href: "/classes", label: "Классы" },
  { href: "/student", label: "Кабинет ученика" },
  { href: "/projects", label: "Проекты" },
  { href: "/results", label: "Результаты" },
  { href: "/analytics", label: "Аналитика" },  
  { href: "/ai", label: "AI-помощник" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();

  return (
    <html
      lang="ru"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-screen bg-[#00091a] text-white">

        {/* ===== Верхнее меню ===== */}
        <header className="h-24 border-b border-slate-800/70 bg-[#00091a]">
          <div className="h-full px-10 flex items-center">

            {/* Логотип */}
            <Link href="/" className="shrink-0">
              <Image
                src="/logo.png"
                alt="InQuest"
                width={170}
                height={60}
                className="w-40 h-auto"
                priority
              />
            </Link>

            {/* Меню */}
            <nav className="flex items-center gap-9 ml-20">
              {navItems.map((item) => {
                const isActive = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`text-base font-medium transition-colors ${
                      isActive
                        ? "text-blue-400"
                        : "text-slate-200 hover:text-blue-400"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Кнопки */}
            <div className="ml-auto flex items-center gap-5">

              <Link
                href="/login"
                className="rounded-xl border border-slate-500 px-7 py-3 font-semibold text-white hover:border-white transition-colors"
              >
                Войти
              </Link>

              <Link
                href="/register"
                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-7 py-3 font-semibold text-white transition-colors"
              >
                Регистрация
              </Link>

            </div>
          </div>
        </header>

        {/* ===== Страницы ===== */}
        <main className="h-[calc(100vh-6rem)] overflow-hidden">
          {children}
        </main>

      </body>
    </html>
  );
}