"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

interface CaseItem {
  id: number;
  title: string;
  class_name: string | null;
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
  title: string;
  section: string;
  class_name: string;
  hypothesis: string;
  work_format: string;
  case_type: string;
  problem_situation: string;
  problem_question: string;
  goal: string;
  tasks: string;
  materials: string;
  basic_level: string;
  research_level: string;
  advanced_level: string;
  project_level: string;
  expected_result: string;
  reflection: string;
  assessment_criteria: string;
}

type CaseUpdate = Omit<CaseForm, "id">;

export default function CasesPage() {
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [selectedCase, setSelectedCase] = useState<number | null>(null);
  const [form, setForm] = useState<CaseForm | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [uploading, setUploading] = useState(false);

  const [openClasses, setOpenClasses] = useState<string[]>([]);

  useEffect(() => {
    loadCases();
  }, []);

  async function loadCases() {
    const { data, error } = await supabase
      .from("cases")
      .select("id, title, class_name")
      .order("id");

    if (error) {
      console.error("Ошибка загрузки кейсов:", error);
      return;
    }

    setCases(data ?? []);
  }

  async function loadMaterials(caseId: number) {
    const { data, error } = await supabase
      .from("case_materials")
      .select(
        "id, case_id, file_name, file_path, created_at"
      )
      .eq("case_id", caseId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(
        "Ошибка получения материалов:",
        error
      );
      setMaterials([]);
      return;
    }

    setMaterials(data ?? []);
  }

  async function uploadMaterial(file: File) {
    if (!form) {
      alert("Сначала выберите кейс.");
      return;
    }

    setUploading(true);

    try {
      const safeFileName = file.name.replace(
        /[^\w.-]/g,
        "_"
      );

      const filePath = `${form.id}/${Date.now()}-${safeFileName}`;

      // 1. Загружаем файл в Storage
      const { error: uploadError } =
        await supabase.storage
          .from("case-materials")
          .upload(filePath, file);

      if (uploadError) {
        console.error(
          "Storage error:",
          uploadError
        );

        alert(
          "Ошибка загрузки файла: " +
            uploadError.message
        );

        return;
      }

      // 2. Сохраняем информацию о файле в БД
      const { error: dbError } =
        await supabase
          .from("case_materials")
          .insert({
            case_id: form.id,
            file_name: file.name,
            file_path: filePath,
          });

      if (dbError) {
        console.error(
          "Database error:",
          dbError
        );

        // Откат: удаляем файл из Storage
        await supabase.storage
          .from("case-materials")
          .remove([filePath]);

        alert(
          "Файл не записался в базу данных: " +
            dbError.message
        );

        return;
      }

      await loadMaterials(form.id);

      alert("Файл успешно загружен.");
    } finally {
      setUploading(false);
    }
  }

  async function createCase() {
    const { data, error } =
      await supabase
        .from("cases")
        .insert({
          title: "Новый кейс",
          section: "",
          class_name: "7 класс",
  hypothesis: "",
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

    const { data, error } =
      await supabase
        .from("cases")
        .select("*")
        .eq("id", id)
        .single();

    if (error) {
      alert(error.message);
      return;
    }

    setForm({
      id: data.id,
      title: data.title ?? "",
      section: data.section ?? "",
      class_name: data.class_name ?? "",
      hypothesis: data.hypothesis ?? "",
      work_format: data.work_format ?? "",
      case_type: data.case_type ?? "",
      problem_situation:
        data.problem_situation ?? "",
      problem_question:
        data.problem_question ?? "",
      goal: data.goal ?? "",
      tasks: data.tasks ?? "",
      materials: data.materials ?? "",
      basic_level:
        data.basic_level ?? "",
      research_level:
        data.research_level ?? "",
      advanced_level:
        data.advanced_level ?? "",
      project_level:
        data.project_level ?? "",
      expected_result:
        data.expected_result ?? "",
      reflection:
        data.reflection ?? "",
      assessment_criteria:
        data.assessment_criteria ?? "",
    });

    await loadMaterials(id);
  }

  async function saveCase() {
    if (!form) return;

    const updateData: CaseUpdate = {
      title: form.title,
      section: form.section,
      class_name: form.class_name,
      hypothesis: form.hypothesis,
      work_format: form.work_format,
      case_type: form.case_type,
      problem_situation:
        form.problem_situation,
      problem_question:
        form.problem_question,
      goal: form.goal,
      tasks: form.tasks,
      materials: form.materials,
      basic_level: form.basic_level,
      research_level:
        form.research_level,
      advanced_level:
        form.advanced_level,
      project_level:
        form.project_level,
      expected_result:
        form.expected_result,
      reflection: form.reflection,
      assessment_criteria:
        form.assessment_criteria,
    };

    const { error } =
      await supabase
        .from("cases")
        .update(updateData)
        .eq("id", form.id);

    if (error) {
      alert(error.message);
      return;
    }

    await loadCases();

    alert("Кейс сохранён.");
  }

  /*
   * Получаем номер класса из class_name.
   *
   * Например:
   * "7А"       → "7"
   * "7Б"       → "7"
   * "11А"      → "11"
   * "7 класс"  → "7"
   */
  function getClassNumber(
    className: string | null
  ): string {
    if (!className) {
      return "Без класса";
    }

    const match =
      className.match(/^\d+/);

    return match
      ? match[0]
      : "Без класса";
  }

  /*
   * Группируем банк кейсов по номеру класса.
   */
  const groupedCases = useMemo(() => {
    const groups: Record<
      string,
      CaseItem[]
    > = {};

    cases.forEach((item) => {
      const classNumber =
        getClassNumber(
          item.class_name
        );

      if (!groups[classNumber]) {
        groups[classNumber] = [];
      }

      groups[classNumber].push(item);
    });

    return groups;
  }, [cases]);

  /*
   * Сортируем группы:
   * 7, 8, 9, 10, 11...
   * "Без класса" отправляем в конец.
   */
  const sortedClassGroups =
    useMemo(() => {
      return Object.keys(
        groupedCases
      ).sort((a, b) => {
        if (a === "Без класса")
          return 1;

        if (b === "Без класса")
          return -1;

        return Number(a) - Number(b);
      });
    }, [groupedCases]);

  /*
   * Если группы появились впервые,
   * открываем первую группу.
   */



  function toggleClass(
    classNumber: string
  ) {
    setOpenClasses((prev) =>
      prev.includes(classNumber)
        ? prev.filter(
            (item) =>
              item !== classNumber
          )
        : [...prev, classNumber]
    );
  }

  return (
    <div className="flex h-screen bg-[#070D19] text-white">

      {/* Левая панель */}
      <aside className="w-80 bg-[#0F172A] border-r border-slate-800 flex flex-col shrink-0">

        <div className="p-6 border-b border-slate-800">
          <h1 className="text-2xl font-bold text-white">
            Кейсы
          </h1>

          <p className="text-sm text-slate-400 mt-1">
            Банк исследовательских кейсов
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

          {sortedClassGroups.length ===
          0 ? (
            <div className="p-6 text-sm text-slate-500">
              Пока нет кейсов.
            </div>
          ) : (
            sortedClassGroups.map(
              (classNumber) => {
                const classCases =
                  groupedCases[
                    classNumber
                  ];

                const isOpen =
                  openClasses.includes(
                    classNumber
                  );

                return (
                  <div
                    key={classNumber}
                    className="border-b border-slate-800/50"
                  >

                    {/* Заголовок группы */}
                    <button
                      type="button"
                      onClick={() =>
                        toggleClass(
                          classNumber
                        )
                      }
                      className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-slate-800/50 transition-colors"
                    >
                      <span className="font-semibold text-slate-200">
                        {classNumber ===
                        "Без класса"
                          ? "Без класса"
                          : `${classNumber} класс`}
                      </span>

                      <span className="text-slate-500 text-sm">
                        {isOpen
                          ? "−"
                          : "+"}
                      </span>
                    </button>

                    {/* Кейсы группы */}
                    {isOpen && (
                      <div className="pb-2">
                        {classCases.map(
                          (item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() =>
                                openCase(
                                  item.id
                                )
                              }
                              className={`w-full text-left pl-10 pr-5 py-3 border-l-4 transition-colors ${
                                selectedCase ===
                                item.id
                                  ? "bg-[#1E293B] text-blue-400 font-medium border-l-blue-500"
                                  : "border-l-transparent hover:bg-slate-800/50 text-slate-400"
                              }`}
                            >
                              {item.title}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              }
            )
          )}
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
                  value={form.title}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      title: e.target.value,
                    })
                  }
                  placeholder="Например: 7.1.1. Алгоритмы"
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                Категория / Раздел программы

                <input
                  value={form.section}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      section:
                        e.target.value,
                    })
                  }
                  placeholder="Укажите категорию"
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

<div className="grid grid-cols-2 gap-4">
  <div>
    Класс

    <input
      value={form.class_name}
      onChange={(e) =>
        setForm({
          ...form,
          class_name: e.target.value,
        })
      }
      placeholder="Например: 7А"
      className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
    />
  </div>

  <div>
    Форма работы

    <input
      value={form.work_format}
      onChange={(e) =>
        setForm({
          ...form,
          work_format: e.target.value,
        })
      }
      placeholder="Выберите форму работы"
      className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
    />
  </div>
</div>

            </div>

            {/* Проблемная ситуация */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">

              <h2 className="text-xl font-semibold text-white mb-3">
                Проблемная ситуация
              </h2>

              <textarea
                rows={5}
                value={
                  form.problem_situation
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    problem_situation:
                      e.target.value,
                  })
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

              <textarea
                rows={3}
                value={
                  form.problem_question
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    problem_question:
                      e.target.value,
                  })
                }
                placeholder="Сформулируйте проблемный вопрос"
                className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />

            </div>
{/* Гипотеза */}
<div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">

  <h2 className="text-xl font-semibold text-white mb-3">
    Гипотеза исследования
  </h2>

  <textarea
    rows={4}
    value={form.hypothesis}
    onChange={(e) =>
      setForm({
        ...form,
        hypothesis: e.target.value,
      })
    }
    placeholder="Сформулируйте гипотезу исследования"
    className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none resize-y"
  />

</div>
            {/* Цель */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">

              <h2 className="text-xl font-semibold text-white mb-3">
                Цель исследования
              </h2>

              <textarea
                rows={3}
                value={form.goal}
                onChange={(e) =>
                  setForm({
                    ...form,
                    goal: e.target.value,
                  })
                }
                placeholder="Укажите цель исследования..."
                className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />

            </div>

            {/* Задачи */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">

              <h2 className="text-xl font-semibold text-white mb-3">
                Задачи исследования
              </h2>

              <textarea
                rows={5}
                value={form.tasks}
                onChange={(e) =>
                  setForm({
                    ...form,
                    tasks:
                      e.target.value,
                  })
                }
                placeholder="Перечислите задачи..."
                className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />

            </div>

            {/* Исходные материалы */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">

              <h2 className="text-xl font-semibold text-white mb-3">
                Исходные материалы
              </h2>

              {materials.length >
              0 ? (
                <div className="space-y-2 mb-4">

                  {materials.map(
                    (material) => {
                      const { data } =
                        supabase.storage
                          .from(
                            "case-materials"
                          )
                          .getPublicUrl(
                            material.file_path
                          );

                      return (
                        <a
                          key={
                            material.id
                          }
                          href={
                            data.publicUrl
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#1A2438] border border-slate-700/50 text-blue-400 hover:text-blue-300 hover:border-blue-500/50 transition-colors"
                        >
                          <span className="truncate">
                            📎{" "}
                            {
                              material.file_name
                            }
                          </span>

                          <span className="text-xs text-slate-500 shrink-0">
                            Открыть
                          </span>
                        </a>
                      );
                    }
                  )}

                </div>
              ) : (
                <p className="text-sm text-slate-500 mb-4">
                  Прикреплённых файлов пока нет.
                </p>
              )}

              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-slate-200 cursor-pointer transition-colors">

                <span>
                  {uploading
                    ? "Загрузка..."
                    : "📎 Прикрепить файл"}
                </span>

                <input
                  type="file"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const file =
                      e.target.files?.[0];

                    if (file) {
                      uploadMaterial(
                        file
                      );
                    }

                    e.target.value =
                      "";
                  }}
                />

              </label>

              <textarea
                rows={5}
                value={form.materials}
                onChange={(e) =>
                  setForm({
                    ...form,
                    materials:
                      e.target.value,
                  })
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
                  value={
                    form.basic_level
                  }
                  onChange={(e) =>
                    setForm({
                      ...form,
                      basic_level:
                        e.target.value,
                    })
                  }
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                Исследовательский уровень

                <textarea
                  rows={3}
                  placeholder="Задания исследовательского уровня..."
                  value={
                    form.research_level
                  }
                  onChange={(e) =>
                    setForm({
                      ...form,
                      research_level:
                        e.target.value,
                    })
                  }
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                Продвинутый уровень

                <textarea
                  rows={3}
                  placeholder="Задания продвинутого уровня..."
                  value={
                    form.advanced_level
                  }
                  onChange={(e) =>
                    setForm({
                      ...form,
                      advanced_level:
                        e.target.value,
                    })
                  }
                  className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                Проектный уровень

                <textarea
                  rows={3}
                  placeholder="Задания проектного уровня..."
                  value={
                    form.project_level
                  }
                  onChange={(e) =>
                    setForm({
                      ...form,
                      project_level:
                        e.target.value,
                    })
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

              <textarea
                rows={4}
                value={
                  form.expected_result
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    expected_result:
                      e.target.value,
                  })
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

              <textarea
                rows={4}
                value={form.reflection}
                onChange={(e) =>
                  setForm({
                    ...form,
                    reflection:
                      e.target.value,
                  })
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

              <textarea
                rows={4}
                value={
                  form.assessment_criteria
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    assessment_criteria:
                      e.target.value,
                  })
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
                  setSelectedCase(null);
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