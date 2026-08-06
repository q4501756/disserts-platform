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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();

  const navItems = [
    { href: "/", label: "Главная" },
    { href: "/cases", label: "Кейсы" },
    { href: "/classes", label: "Классы" },
    { href: "/projects", label: "Проекты" },
    { href: "/results", label: "Результаты" },
    { href: "/analytics", label: "Аналитика" },
    { href: "/ai", label: "AI-помощник" },
  ];

  return (
    <html
      lang="ru"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#00091a] text-white">
        <div className="h-screen flex overflow-hidden">
          
          {/* Сайдбар слева */}
          <aside className="w-64 bg-[#111827] border-r border-slate-700 flex flex-col shrink-0">
            <div className="p-6 border-b border-slate-700">
              <Image
                src="/logo.png"
                alt="InQuest"
                width={150}
                height={60}
                className="w-36 h-auto"
                priority
              />
            </div>

            {/* Динамическая навигация с подсветкой */}
            <nav className="flex-1 px-6 py-8">
              <ul className="space-y-5">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={`block transition ${
                          isActive
                            ? "text-blue-400 font-semibold"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="p-6 border-t border-slate-700">
              <Link
                href="/login"
                className="block w-full rounded-xl bg-blue-600 hover:bg-blue-700 transition py-3 text-center font-semibold text-white"
              >
                Войти
              </Link>
            </div>
          </aside>

          {/* Основной контент страницы справа */}
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>

        </div>
      </body>
    </html>
  );
}