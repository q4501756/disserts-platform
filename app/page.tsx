import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <div className="h-screen flex bg-[#00091a] text-white overflow-hidden">

      {/* ===== Sidebar ===== */}



      {/* ===== Main ===== */}

      <main className="flex-1 flex flex-col justify-center px-14">

        {/* Hero */}

        <section className="grid grid-cols-2 gap-10 items-center">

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

              Веб-платформа для создания, проведения и анализа исследовательских
              кейсов по информатике.

            </p>

          </div>

          <div className="flex justify-center">

            <Image
              src="/images/hero.png"
              alt="InQuest"
              width={560}
              height={420}
              priority
              className="shadow-2xl"
              className="opacity-50"
            />

          </div>

        </section>

        {/* Cards */}

        <section className="grid grid-cols-2 gap-8 mt-10">

          <div className="bg-white rounded-3xl p-8 text-slate-900 shadow-xl">

            <h3 className="text-3xl font-bold mb-6">
              Кабинет учителя
            </h3>

            <ul className="space-y-4 text-lg">

              <li>→ Создание исследований</li>

              <li>→ Назначение классам</li>

              <li>→ Мониторинг выполнения</li>

              <li>→ Анализ результатов</li>

            </ul>

          </div>

          <div className="bg-white rounded-3xl p-8 text-slate-900 shadow-xl">

            <h3 className="text-3xl font-bold mb-6">
              Кабинет ученика
            </h3>

            <ul className="space-y-4 text-lg">

              <li>→ Выполнение исследований</li>

              <li>→ Работа с материалами</li>

              <li>→ Отправка ответов</li>

              <li>→ Получение обратной связи</li>

            </ul>

          </div>

        </section>

      </main>

    </div>
  );
}