"use client";

import Link from "next/link";

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-[#07152B] text-white p-10">

      {/* Заголовок */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold">
          Панель администратора
        </h1>

        <p className="mt-2 text-slate-400">
          Управление платформой InQuest
        </p>
      </div>

      {/* Рабочие кабинеты */}
      <section className="mb-10">
        <h2 className="text-xl font-semibold mb-5">
          Рабочие кабинеты
        </h2>

        <div className="grid md:grid-cols-2 gap-6">

          <Link
            href="/teacher"
            className="rounded-2xl bg-[#111827] border border-slate-700 p-8 hover:border-blue-500 hover:shadow-lg hover:shadow-blue-500/10 transition"
          >
            <div className="text-5xl mb-5">👨‍🏫</div>

            <h3 className="text-2xl font-bold mb-2">
              Кабинет учителя
            </h3>

            <p className="text-slate-400">
              Создание кейсов, управление классами,
              просмотр результатов учащихся.
            </p>

            <div className="mt-6 text-blue-400 font-semibold">
              Открыть →
            </div>
          </Link>

          <Link
            href="/student"
            className="rounded-2xl bg-[#111827] border border-slate-700 p-8 hover:border-cyan-500 hover:shadow-lg hover:shadow-cyan-500/10 transition"
          >
            <div className="text-5xl mb-5">👨‍🎓</div>

            <h3 className="text-2xl font-bold mb-2">
              Кабинет ученика
            </h3>

            <p className="text-slate-400">
              Выполнение кейсов, получение обратной связи,
              просмотр собственных результатов.
            </p>

            <div className="mt-6 text-cyan-400 font-semibold">
              Открыть →
            </div>
          </Link>

        </div>
      </section>

      {/* Администрирование */}
      <section>

        <h2 className="text-xl font-semibold mb-5">
          Администрирование платформы
        </h2>

        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-6">

          <div className="rounded-2xl bg-[#111827] border border-slate-700 p-6">
            <div className="text-3xl mb-3">🏫</div>

            <h3 className="font-semibold text-lg mb-2">
              Школы
            </h3>

            <p className="text-slate-400 text-sm">
              Регистрация и управление образовательными организациями.
            </p>

            <div className="mt-5 text-xs text-blue-400">
              Скоро
            </div>
          </div>

          <div className="rounded-2xl bg-[#111827] border border-slate-700 p-6">
            <div className="text-3xl mb-3">👥</div>

            <h3 className="font-semibold text-lg mb-2">
              Пользователи
            </h3>

            <p className="text-slate-400 text-sm">
              Управление администраторами, учителями и учениками.
            </p>

            <div className="mt-5 text-xs text-blue-400">
              Скоро
            </div>
          </div>

          <div className="rounded-2xl bg-[#111827] border border-slate-700 p-6">
            <div className="text-3xl mb-3">📊</div>

            <h3 className="font-semibold text-lg mb-2">
              Статистика
            </h3>

            <p className="text-slate-400 text-sm">
              Общая аналитика использования платформы.
            </p>

            <div className="mt-5 text-xs text-blue-400">
              Скоро
            </div>
          </div>

          <div className="rounded-2xl bg-[#111827] border border-slate-700 p-6">
            <div className="text-3xl mb-3">⚙️</div>

            <h3 className="font-semibold text-lg mb-2">
              Настройки
            </h3>

            <p className="text-slate-400 text-sm">
              Конфигурация платформы и системные параметры.
            </p>

            <div className="mt-5 text-xs text-blue-400">
              Скоро
            </div>
          </div>

        </div>

      </section>

    </div>
  );
}