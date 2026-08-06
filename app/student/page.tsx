export default function StudentPage() {
  return (
    <div className="min-h-screen bg-[#07152B] text-white p-10">

      <div className="mb-10">
        <h1 className="text-3xl font-bold">
          Кабинет ученика
        </h1>

        <p className="mt-2 text-slate-400">
          Добро пожаловать в личный кабинет.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-6">
          <p className="text-slate-400 text-sm">
            Назначено кейсов
          </p>

          <h2 className="text-4xl font-bold mt-2">
            0
          </h2>

          <p className="text-slate-500 text-sm mt-4">
            Доступно к выполнению
          </p>
        </div>

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-6">
          <p className="text-slate-400 text-sm">
            Выполнено
          </p>

          <h2 className="text-4xl font-bold mt-2">
            0
          </h2>

          <p className="text-slate-500 text-sm mt-4">
            Завершённых кейсов
          </p>
        </div>

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-6">
          <p className="text-slate-400 text-sm">
            Средний балл
          </p>

          <h2 className="text-4xl font-bold mt-2">
            —
          </h2>

          <p className="text-slate-500 text-sm mt-4">
            После проверки учителем
          </p>
        </div>

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-6">
          <p className="text-slate-400 text-sm">
            Прогресс
          </p>

          <h2 className="text-4xl font-bold mt-2">
            0%
          </h2>

          <p className="text-slate-500 text-sm mt-4">
            Выполнение программы
          </p>
        </div>

      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-8">

          <h2 className="text-xl font-semibold mb-6">
            Быстрые действия
          </h2>

          <div className="space-y-4">

            <button className="w-full bg-cyan-600 hover:bg-cyan-700 rounded-xl py-3 font-semibold transition">
              Открыть мои кейсы
            </button>

            <button className="w-full bg-slate-800 hover:bg-slate-700 rounded-xl py-3 font-semibold transition">
              Посмотреть результаты
            </button>

            <button className="w-full bg-slate-800 hover:bg-slate-700 rounded-xl py-3 font-semibold transition">
              История выполненных кейсов
            </button>

          </div>

        </div>

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-8">

          <h2 className="text-xl font-semibold mb-6">
            Последняя активность
          </h2>

          <div className="text-slate-400 space-y-3">

            <p>Активность отсутствует.</p>

            <p>
              После назначения первого кейса здесь появится информация
              о ходе его выполнения и комментариях учителя.
            </p>

          </div>

        </div>

      </div>

    </div>
  );
}