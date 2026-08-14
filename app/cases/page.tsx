"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface CaseItem {
  id: number;
  title: string;
}

interface Material {
  id: string;
  case_id: number;
  file_name: string;
  file_path: string;
  created_at?: string;
}

interface CaseForm {
  id: number;
  title?: string;
  section?: string;
  class_name?: string;
  deadline?: string;
  work_format?: string;
  case_type?: string;
  problem_situation?: string;
  problem_question?: string;
  goal?: string;
  tasks?: string;
  materials?: string;
  basic_level?: string;
  research_level?: string;
  advanced_level?: string;
  project_level?: string;
  expected_result?: string;
  reflection?: string;
  assessment_criteria?: string;
  [key: string]: any;
}

export default function CasesPage() {
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [selectedCase, setSelectedCase] = useState<number | null>(null);
  const [form, setForm] = useState<CaseForm | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadCases();
  }, []);

  async function loadCases() {
    const { data, error } = await supabase
      .from("cases")
      .select("id,title")
      .order("id");

    if (error) {
      console.error("Ошибка загрузки кейсов:", error);
      return;
    }

    if (data) {
      setCases(data);
    }
  }

  async function loadMaterials(caseId: number) {
  const { data, error } = await supabase.storage
    .from("case-materials")
    .list(String(caseId), {
      sortBy: {
        column: "created_at",
        order: "desc",
      },
    });

  if (error) {
    console.error("Ошибка получения файлов:", error);
    setMaterials([]);
    return;
  }

  const files = (data ?? []).map((file) => ({
    id: `${caseId}-${file.name}`,
    case_id: caseId,
    file_name: file.name,
    file_path: `${caseId}/${file.name}`,
  }));

  setMaterials(files);
}
  async function uploadMaterial(file: File) {
    if (!form) {
      alert("Сначала выберите кейс.");
      return;
    }

    setUploading(true);

    try {
      const safeFileName = file.name.replace(/[^\w.-]/g, "_");
      const filePath = `${form.id}/${Date.now()}-${safeFileName}`;

      // 1. Загрузка файла в Storage
      const { error: uploadError } = await supabase.storage
        .from("case-materials")
        .upload(filePath, file);

      if (uploadError) {
        console.error("Storage error:", uploadError);
        alert("Ошибка загрузки файла: " + uploadError.message);
        return;
      }

      // 2. Запись в таблицу case_materials
      const { error: dbError } = await supabase
        .from("case_materials")
        .insert({
          case_id: form.id,
          file_name: file.name,
          file_path: filePath,
        });

      if (dbError) {
        console.error("Database error:", dbError);
        // Откат: удаление мусора из Storage при ошибке записи в БД
        await supabase.storage.from("case-materials").remove([filePath]);
        alert("Файл не записался в базу данных: " + dbError.message);
        return;
      }

      // 3. Обновление списка
      await loadMaterials(form.id);
      alert("Файл успешно загружен.");
    } finally {
      setUploading(false);
    }
  }

  async function createCase() {
    const { data, error } = await supabase
      .from("cases")
      .insert({
        title: "Новый кейс",
        section: "",
        class_name: "7 класс",
        deadline: null,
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

    if (data) {
      await openCase(data.id);
    }
  }

  async function openCase(id: number) {
    setSelectedCase(id);

    const { data, error } = await supabase
      .from("cases")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      alert(error.message);
      return;
    }

    setForm(data);
    await loadMaterials(id);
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

    await loadCases();
    alert("Кейс сохранён.");
  }

  return (
    <div className="flex h-screen bg-[#070D19] text-white">
      {/* Левая панель */}
      <aside className="w-80 bg-[#0F172A] border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-800">
          <h1 className="text-2xl font-bold text-white">Кейсы</h1>
          <p className="text-sm text-slate-400 mt-1">
            Управление исследовательскими кейсами
          </p>

          <button
            type="button"
            onClick={createCase}
            className="w-full mt-5 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
          >
            + Добавить кейс
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {cases.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openCase(item.id)}
              className={`w-full text-left px-6 py-4 border-b border-slate-800/50 transition-colors ${
                selectedCase === item.id
                  ? "bg-[#1E293B] text-blue-400 font-medium border-l-4 border-l-blue-500"
                  : "hover:bg-slate-800/50 text-slate-300"
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>
      </aside>

      {/* Правая часть */}
      <main className="flex-1 overflow-y-auto p-8 bg-[#070D19]">
        {!form ? (
          <div className="text-slate-500 h-full flex items-center justify-center">
            Выберите кейс или создайте новый.
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-6 pb-12">
            <h1 className="text-3xl font-bold text-white mb-6">
              Редактор кейса
            </h1>

            {/* Паспорт кейса */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-semibold text-white mb-2">
                Паспорт кейса
              </h2>

              <div>
               Название кейса
                <input
                  value={form.title ?? ""}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Введите название кейса..."
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                Категория / Раздел программы
                <input
                  value={form.section ?? ""}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  placeholder="Укажите категорию"
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  Класс
                  <input
                    value={form.class_name ?? ""}
                    onChange={(e) => setForm({ ...form, class_name: e.target.value })}
                    placeholder="Например: 7"
                    className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  Дата сдачи работы
                  <input
                    type="date"
                    value={form.deadline ?? ""}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
               Форма работы
                <input
                  value={form.work_format ?? ""}
                  onChange={(e) => setForm({ ...form, work_format: e.target.value })}
                  placeholder="Выберите форму работы"
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Проблемная ситуация */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
              <h2 className="text-xl font-semibold text-white mb-3">
                Проблемная ситуация
              </h2>
             Описание
              <textarea
                rows={5}
                value={form.problem_situation ?? ""}
                onChange={(e) =>
                  setForm({ ...form, problem_situation: e.target.value })
                }
                placeholder="Опишите проблемную ситуацию..."
                className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Проблемный вопрос */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
              <h2 className="text-xl font-semibold text-white mb-3">
                Проблемный вопрос
              </h2>
              Вопрос
              <textarea
                rows={3}
                value={form.problem_question ?? ""}
                onChange={(e) =>
                  setForm({ ...form, problem_question: e.target.value })
                }
                placeholder="Сформулируйте проблемный вопрос..."
                className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Цель */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
              <h2 className="text-xl font-semibold text-white mb-3">
                Цель исследования
              </h2>
              Описание цели
              <textarea
                rows={3}
                value={form.goal ?? ""}
                onChange={(e) => setForm({ ...form, goal: e.target.value })}
                placeholder="Укажите цель исследования..."
                className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Задачи */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
              <h2 className="text-xl font-semibold text-white mb-3">
                Задачи исследования
              </h2>
              Перечень задач
              <textarea
                rows={5}
                value={form.tasks ?? ""}
                onChange={(e) => setForm({ ...form, tasks: e.target.value })}
                placeholder="Перечислите задачи..."
                className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Исходные материалы */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
              <h2 className="text-xl font-semibold text-white mb-3">
                Исходные материалы
              </h2>

              Материалы и ссылки

              {/* Список загруженных файлов */}
              {materials.length > 0 ? (
                <div className="space-y-2 mb-4">
                  {materials.map((material) => {
                    const { data } = supabase.storage
                      .from("case-materials")
                      .getPublicUrl(material.file_path);

                    return (
                      <a
                        key={material.id}
                        href={data.publicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#1A2438] border border-slate-700/50 text-blue-400 hover:text-blue-300 hover:border-blue-500/50 transition-colors"
                      >
                        <span className="truncate">📎 {material.file_name}</span>
                        <span className="text-xs text-slate-500 shrink-0">
                          Открыть
                        </span>
                      </a>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-500 mb-4">
                  Прикреплённых файлов пока нет.
                </p>
              )}

              {/* Кнопка добавления файла */}
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-slate-200 cursor-pointer transition-colors">
                <span>{uploading ? "Загрузка..." : "📎 Прикрепить файл"}</span>
                <input
                  type="file"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadMaterial(file);
                    e.target.value = "";
                  }}
                />
              </label>

              {/* Поле текстовых ссылок */}
              <textarea
                rows={5}
                value={form.materials ?? ""}
                onChange={(e) =>
                  setForm({ ...form, materials: e.target.value })
                }
                placeholder="Укажите используемые материалы или ссылки..."
                className="mt-4 w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Исследование */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-semibold text-white mb-2">
                Исследование
              </h2>

              <div>
                Базовый уровень
                <textarea
                  rows={3}
                  placeholder="Задания базового уровня..."
                  value={form.basic_level ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, basic_level: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
               Исследовательский уровень
                <textarea
                  rows={3}
                  placeholder="Задания исследовательского уровня..."
                  value={form.research_level ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, research_level: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                Продвинутый уровень
                <textarea
                  rows={3}
                  placeholder="Задания продвинутого уровня..."
                  value={form.advanced_level ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, advanced_level: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
               Проектный уровень
                <textarea
                  rows={3}
                  placeholder="Задания проектного уровня..."
                  value={form.project_level ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, project_level: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Результат */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
              <h2 className="text-xl font-semibold text-white mb-3">
                Результат исследования
              </h2>
              Ожидаемый результат
              <textarea
                rows={4}
                value={form.expected_result ?? ""}
                onChange={(e) =>
                  setForm({ ...form, expected_result: e.target.value })
                }
                placeholder="Опишите результат..."
                className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Рефлексия */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
              <h2 className="text-xl font-semibold text-white mb-3">
                Рефлексия
              </h2>
             Вопросы рефлексии
              <textarea
                rows={4}
                value={form.reflection ?? ""}
                onChange={(e) =>
                  setForm({ ...form, reflection: e.target.value })
                }
                placeholder="Вопросы для проведения рефлексии..."
                className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Критерии */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
              <h2 className="text-xl font-semibold text-white mb-3">
                Критерии оценивания
              </h2>
              Критерии
              <textarea
                rows={4}
                value={form.assessment_criteria ?? ""}
                onChange={(e) =>
                  setForm({ ...form, assessment_criteria: e.target.value })
                }
                placeholder="Укажите критерии оценивания..."
                className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Кнопки управления */}
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  setForm(null);
                  setMaterials([]);
                }}
                className="px-6 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-slate-300 font-medium transition-colors"
              >
                Отмена
              </button>

              <button
                type="button"
                onClick={saveCase}
                className="px-8 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg shadow-blue-600/20 transition-colors"
              >
                Сохранить
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Вспомогательный компонент для заголовков с подсказкой (i)
function LabelWithInfo({ text }: { text: string }) {
  return (
    <label className="flex items-center gap-1.5 text-sm font-medium text-slate-300 mb-2">
      <span>{text}</span>
      <span className="inline-flex items-center justify-center w-4 h-4 text-[10px] text-slate-400 border border-slate-600 rounded-full cursor-pointer hover:text-white hover:border-slate-400 transition-colors">
        i
      </span>
    </label>
  );
}

