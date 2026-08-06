export default function TeacherPage() {
  return (
    <div className="min-h-screen bg-[#07152B] text-white p-10">

      <div className="mb-10">
        <h1 className="text-3xl font-bold">
          Кабинет учителя
        </h1>

        <p className="mt-2 text-slate-400">
          Добро пожаловать в рабочее пространство преподавателя.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-6">
          <p className="text-slate-400 text-sm">
            Кейсы
          </p>

          <h2 className="text-4xl font-bold mt-2">
            0
          </h2>

          <p className="text-slate-500 text-sm mt-4">
            Создано кейсов
          </p>
        </div>

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-6">
          <p className="text-slate-400 text-sm">
            Классы
          </p>

          <h2 className="text-4xl font-bold mt-2">
            0
          </h2>

          <p className="text-slate-500 text-sm mt-4">
            Подключено классов
          </p>
        </div>

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-6">
          <p className="text-slate-400 text-sm">
            Ученики
          </p>

          <h2 className="text-4xl font-bold mt-2">
            0
          </h2>

          <p className="text-slate-500 text-sm mt-4">
            Зарегистрировано учеников
          </p>
        </div>

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-6">
          <p className="text-slate-400 text-sm">
            Выполнено работ
          </p>

          <h2 className="text-4xl font-bold mt-2">
            0
          </h2>

          <p className="text-slate-500 text-sm mt-4">
            Проверено заданий
          </p>
        </div>

      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-8">

          <h2 className="text-xl font-semibold mb-6">
            Быстрые действия
          </h2>

          <div className="space-y-4">

            <button className="w-full bg-blue-600 hover:bg-blue-700 rounded-xl py-3 font-semibold transition">
              Создать кейс
            </button>

            <button className="w-full bg-slate-800 hover:bg-slate-700 rounded-xl py-3 font-semibold transition">
              Добавить класс
            </button>

            <button className="w-full bg-slate-800 hover:bg-slate-700 rounded-xl py-3 font-semibold transition">
              Просмотреть аналитику
            </button>

          </div>

        </div>

        <div className="bg-[#111827] rounded-2xl border border-slate-700 p-8">

          <h2 className="text-xl font-semibold mb-6">
            Последняя активность
          </h2>

          <div className="text-slate-400 space-y-3">

            <p>Пока нет данных.</p>

            <p>
              После создания исследовательских кейсов и подключения классов
              здесь будет отображаться активность учащихся.
            </p>

          </div>

        </div>

      </div>

    </div>
  );
}