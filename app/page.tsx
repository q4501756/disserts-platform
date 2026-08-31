import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
  
    

  <div className="h-full overflow-hidden bg-[#00091a] text-white">
      

      {/* ===== Sidebar ===== */}



      {/* ===== Main ===== */}

      <main className="flex-1 flex flex-col justify-start px-14">

        {/* Hero */}
        

        <section className="h-[calc(100%-180px)] grid grid-cols-2 gap-10 items-center">

          <div>
           
            <h1 className="text-5xl font-bold leading-tight">

              Проблемное обучение
              <br />
              в информатике

            </h1>

            <h2 className="text-3xl text-blue-400 font-semibold mt-3">
              с платформой InQuest
            </h2>

            <p className="mt-8 text-slate-300 text-lg leading-8 max-w-xl">

              Развитие исследовательской деятельности учащихся через решение проблемных ситуаций, исследований и практических заданий

            </p>
<div className="flex gap-4 mt-8">
  <Link
    href="/login"
    className="w-52 text-center px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
  >
    Вход для учителя
  </Link>

  <Link
    href="/student/login"
    className="w-52 text-center px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
  >
    Вход для ученика
  </Link>

</div>
          </div>

          <div className="flex justify-center">

            <Image
              src="/images/hero.png"
              alt="InQuest"
              width={700}
              height={525}
              priority
              className="opacity-50"
            />

          </div>

        </section>

 {/* ===== Информационный блок ===== */}
<section className="mt-10  pt-6">
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 relative">

    {/* 1. Академическая шапка (ФГОС) */}
    <div className="flex gap-4 px-6 py-6 relative">
      <div className="w-16 h-16 shrink-0 rounded-2xl bg-[#0a1835] border border-blue-500/20 flex items-center justify-center shadow-lg shadow-blue-950/50">
        <svg className="w-8 h-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
        </svg>
      </div>

      <div>
        <h3 className="text-sm font-semibold leading-6 text-white">
          Соответствует<br />образовательным стандартам
        </h3>
        <p className="mt-2 text-xs leading-5 text-slate-400">
          Платформа разработана с учётом<br />требований ГОСО.
        </p>
      </div>

      {/* Вертикальный разделитель */}
      <div className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 w-[1px] h-12 bg-slate-800/80" />
    </div>

    {/* 2. Щит (Безопасность) */}
    <div className="flex gap-4 px-6 py-6 relative">
      <div className="w-16 h-16 shrink-0 rounded-2xl bg-[#0a1835] border border-blue-500/20 flex items-center justify-center shadow-lg shadow-blue-950/50">
        <svg className="w-8 h-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      </div>

      <div>
        <h3 className="text-sm font-semibold leading-6 text-white">
          Безопасная и надёжная<br />платформа
        </h3>
        <p className="mt-2 text-xs leading-5 text-slate-400">
          Защита данных и конфиденциальность<br />на всех уровнях.
        </p>
      </div>

      {/* Вертикальный разделитель */}
      <div className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 w-[1px] h-12 bg-slate-800/80" />
    </div>

    {/* 3. График (Аналитика) */}
    <div className="flex gap-4 px-6 py-6 relative">
      <div className="w-16 h-16 shrink-0 rounded-2xl bg-[#0a1835] border border-blue-500/20 flex items-center justify-center shadow-lg shadow-blue-950/50">
        <svg className="w-8 h-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      </div>

      <div>
        <h3 className="text-sm font-semibold leading-6 text-white">
          Аналитика и прогресс<br />в реальном времени
        </h3>
        <p className="mt-2 text-xs leading-5 text-slate-400">
          Отслеживайте результаты и развитие<br />исследовательских навыков.
        </p>
      </div>

      {/* Вертикальный разделитель */}
      <div className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 w-[1px] h-12 bg-slate-800/80" />
    </div>

    {/* 4. Люди (Пользователи) */}
    <div className="flex gap-4 px-6 py-6 relative">
      <div className="w-16 h-16 shrink-0 rounded-2xl bg-[#0a1835] border border-blue-500/20 flex items-center justify-center shadow-lg shadow-blue-950/50">
        <svg className="w-8 h-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      </div>

      <div>
        <h3 className="text-sm font-semibold leading-6 text-white">
          Для учителей<br />и учащихся
        </h3>
        <p className="mt-2 text-xs leading-5 text-slate-400">
          Индивидуальные инструменты<br />для эффективного обучения.
        </p>
      </div>
    </div>

  </div>
</section>

      </main>

    </div>
  );
}