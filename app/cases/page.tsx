"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface CaseItem {
  id: number;
  title: string;
}

export default function CasesPage() {
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [selectedCase, setSelectedCase] = useState<number | null>(null);
  const [form, setForm] = useState<any>(null);

  useEffect(() => {
    loadCases();
  }, []);

  async function loadCases() {
    const { data } = await supabase
      .from("cases")
      .select("id,title")
      .order("id");

    if (data) setCases(data);
  }

  async function createCase() {
    const { data, error } = await supabase
      .from("cases")
      .insert({
        title: "Новый кейс",
        section: "",
        class_name: "7 класс",
        duration: "",
        work_format: "",
        case_type: "Основной",
      })
      .select()
      .single();

    if (error) {
      alert(error.message);
      return;
    }

    await loadCases();
    openCase(data.id);
  }

  async function openCase(id: number) {
    setSelectedCase(id);

    const { data } = await supabase
      .from("cases")
      .select("*")
      .eq("id", id)
      .single();

    setForm(data);
  }

  async function saveCase() {
    if (!form) return;

    const { error } = await supabase
      .from("cases")
      .update(form)
      .eq("id", form.id);

    if (error) {
      alert(error.message);
      return;
    }

    loadCases();
    alert("Кейс сохранён");
  }

  return (
    <div className="h-full flex">

      {/* Левая панель */}

      <aside className="w-80 bg-[#111827] border-r border-slate-700 flex flex-col">

        <div className="p-6 border-b border-slate-700">

          <h1 className="text-2xl font-bold text-white">
            Кейсы
          </h1>

          <p className="text-slate-400 mt-2">
            Управление исследовательскими кейсами
          </p>

          <button
            onClick={createCase}
            className="mt-6 w-full rounded-xl bg-blue-600 hover:bg-blue-700 py-3 font-semibold"
          >
            + Добавить кейс
          </button>

        </div>

        <div className="flex-1 overflow-y-auto">

          {cases.map((item) => (

            <button
              key={item.id}
              onClick={() => openCase(item.id)}
              className={`w-full text-left px-6 py-4 border-b border-slate-800 transition
              ${
                selectedCase === item.id
                  ? "bg-slate-800 text-blue-400"
                  : "hover:bg-slate-800 text-white"
              }`}
            >
              {item.title}
            </button>

          ))}

        </div>

      </aside>

      {/* Правая часть */}

      <main className="flex-1 overflow-y-auto p-8 bg-[#07152B]">

        {!form ? (

          <div className="text-slate-500 h-full flex items-center justify-center">
            Выберите кейс или создайте новый.
          </div>

        ) : (

          <div className="max-w-6xl mx-auto space-y-8">

            <h1 className="text-3xl font-bold">
              Редактор кейса
            </h1>

            {/* Паспорт */}

            <div className="bg-[#111827] rounded-2xl p-6 space-y-4">

              <h2 className="text-xl font-semibold">
                Паспорт кейса
              </h2>

              <input
                value={form.title ?? ""}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="Название"
                className="w-full rounded-xl bg-slate-800 p-3"
              />

              <input
                value={form.section ?? ""}
                onChange={(e) =>
                  setForm({ ...form, section: e.target.value })
                }
                placeholder="Раздел программы"
                className="w-full rounded-xl bg-slate-800 p-3"
              />

              <input
                value={form.class_name ?? ""}
                onChange={(e) =>
                  setForm({ ...form, class_name: e.target.value })
                }
                placeholder="Класс"
                className="w-full rounded-xl bg-slate-800 p-3"
              />

              <input
                value={form.duration ?? ""}
                onChange={(e) =>
                  setForm({ ...form, duration: e.target.value })
                }
                placeholder="Продолжительность"
                className="w-full rounded-xl bg-slate-800 p-3"
              />

              <input
                value={form.work_format ?? ""}
                onChange={(e) =>
                  setForm({ ...form, work_format: e.target.value })
                }
                placeholder="Форма работы"
                className="w-full rounded-xl bg-slate-800 p-3"
              />

            </div>
                        {/* Проблемная ситуация */}

            <div className="bg-[#111827] rounded-2xl p-6 space-y-4">

              <h2 className="text-xl font-semibold">
                Проблемная ситуация
              </h2>

              <textarea
                rows={6}
                value={form.problem_situation ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    problem_situation: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

            </div>

            {/* Проблемный вопрос */}

            <div className="bg-[#111827] rounded-2xl p-6">

              <h2 className="text-xl font-semibold mb-4">
                Проблемный вопрос
              </h2>

              <textarea
                rows={4}
                value={form.problem_question ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    problem_question: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

            </div>

            {/* Цель */}

            <div className="bg-[#111827] rounded-2xl p-6">

              <h2 className="text-xl font-semibold mb-4">
                Цель исследования
              </h2>

              <textarea
                rows={3}
                value={form.goal ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    goal: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

            </div>

            {/* Задачи */}

            <div className="bg-[#111827] rounded-2xl p-6">

              <h2 className="text-xl font-semibold mb-4">
                Задачи исследования
              </h2>

              <textarea
                rows={6}
                value={form.tasks ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    tasks: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

            </div>

            {/* Исходные материалы */}

            <div className="bg-[#111827] rounded-2xl p-6">

              <h2 className="text-xl font-semibold mb-4">
                Исходные материалы
              </h2>

              <textarea
                rows={6}
                value={form.materials ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    materials: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

            </div>

            {/* Исследование */}

            <div className="bg-[#111827] rounded-2xl p-6 space-y-6">

              <h2 className="text-xl font-semibold">
                Исследование
              </h2>

              <textarea
                rows={4}
                placeholder="Базовый уровень"
                value={form.basic_level ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    basic_level: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

              <textarea
                rows={4}
                placeholder="Исследовательский уровень"
                value={form.research_level ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    research_level: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

              <textarea
                rows={4}
                placeholder="Продвинутый уровень"
                value={form.advanced_level ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    advanced_level: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

              <textarea
                rows={4}
                placeholder="Проектный уровень"
                value={form.project_level ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    project_level: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

            </div>

            {/* Результат */}

            <div className="bg-[#111827] rounded-2xl p-6">

              <h2 className="text-xl font-semibold mb-4">
                Результат исследования
              </h2>

              <textarea
                rows={5}
                value={form.expected_result ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    expected_result: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

            </div>

            {/* Рефлексия */}

            <div className="bg-[#111827] rounded-2xl p-6">

              <h2 className="text-xl font-semibold mb-4">
                Рефлексия
              </h2>

              <textarea
                rows={6}
                value={form.reflection ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    reflection: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

            </div>

            {/* Критерии */}

            <div className="bg-[#111827] rounded-2xl p-6">

              <h2 className="text-xl font-semibold mb-4">
                Критерии оценивания
              </h2>

              <textarea
                rows={6}
                value={form.assessment_criteria ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    assessment_criteria: e.target.value,
                  })
                }
                className="w-full rounded-xl bg-slate-800 p-3"
              />

            </div>

            <div className="flex justify-end">

              <button
                onClick={saveCase}
                className="px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-700"
              >
                Сохранить кейс
              </button>

            </div>

          </div>

        )}

      </main>

    </div>
  );
}