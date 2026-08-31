"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Work {
  id: number;
  student_id: number;
  task_id: number;
  answer: string | null;
  file_url: string | null;
  teacher_comment: string | null;
  score: number | null;
  submitted_at: string | null;
  level: string | null;

  student: {
    full_name: string;
    class_id: number;
    class_name: string;
  };

  case_title: string;
  max_score: number | null;
}

const LEVEL_LABELS: Record<string, string> = {
  basic: "Базовый",
  research: "Исследовательский",
  advanced: "Продвинутый",
  project: "Проектный",
};

type Filter = "all" | "pending" | "checked";

export default function WorksPage() {
  const [works, setWorks] = useState<Work[]>([]);
  const [selectedWork, setSelectedWork] =
    useState<Work | null>(null);

  const [filter, setFilter] =
    useState<Filter>("all");

  const [comment, setComment] =
    useState("");

  const [score, setScore] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  useEffect(() => {
    loadWorks();
  }, []);

  async function loadWorks() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setError("Не удалось определить учителя.");
        return;
      }

      // Находим учителя
      const {
        data: teacher,
        error: teacherError,
      } = await supabase
        .from("teachers")
        .select("id")
        .eq("auth_id", user.id)
        .single();

      if (teacherError || !teacher) {
        setError("Профиль учителя не найден.");
        return;
      }

      // Получаем классы этого учителя
      const {
        data: classes,
        error: classesError,
      } = await supabase
        .from("classes")
        .select("id, name")
        .eq("teacher_id", teacher.id);

      if (classesError) {
        setError(classesError.message);
        return;
      }

      const classIds =
        (classes ?? []).map(
          (item) => item.id
        );

      if (classIds.length === 0) {
        setWorks([]);
        return;
      }

      const classMap = new Map(
        (classes ?? []).map((item) => [
          item.id,
          item.name,
        ])
      );

      // Получаем учеников этих классов
      const {
        data: students,
        error: studentsError,
      } = await supabase
        .from("students")
        .select(
          "id, full_name, class_id"
        )
        .in("class_id", classIds);

      if (studentsError) {
        setError(studentsError.message);
        return;
      }

      const studentIds =
        (students ?? []).map(
          (item) => item.id
        );

      if (studentIds.length === 0) {
        setWorks([]);
        return;
      }

      const studentMap = new Map(
        (students ?? []).map((item) => [
          item.id,
          {
            full_name: item.full_name,
            class_id: item.class_id,
            class_name:
              classMap.get(item.class_id) || "",
          },
        ])
      );

      // Получаем ответы учеников
      const {
        data: answers,
        error: answersError,
      } = await supabase
        .from("student_answers")
        .select(`
          id,
          student_id,
          task_id,
          answer,
          file_url,
          teacher_comment,
          score,
          submitted_at,
          level,
          tasks (
            case_id,
            max_score,
            cases (
              title
            )
          )
        `)
        .in("student_id", studentIds)
        .order("submitted_at", {
          ascending: false,
        });

      if (answersError) {
        setError(answersError.message);
        return;
      }

      const formattedWorks: Work[] =
        (answers ?? []).map(
          (item: any) => ({
            id: item.id,
            student_id: item.student_id,
            task_id: item.task_id,
            answer: item.answer,
            file_url: item.file_url,
            teacher_comment:
              item.teacher_comment,
            score: item.score,
            submitted_at:
              item.submitted_at,
            level: item.level,

            student:
              studentMap.get(
                item.student_id
              ) || {
                full_name: "",
                class_id: 0,
                class_name: "",
              },

            case_title:
              item.tasks?.cases?.title ||
              "Без названия",

            max_score:
              item.tasks?.max_score ?? null,
          })
        );

      setWorks(formattedWorks);
    } catch (err) {
      console.error(err);
      setError(
        "Не удалось загрузить работы."
      );
    } finally {
      setLoading(false);
    }
  }

  function openWork(work: Work) {
    setSelectedWork(work);
    setComment(
      work.teacher_comment || ""
    );
    setScore(
      work.score !== null
        ? String(work.score)
        : ""
    );
    setError("");
  }

  function closeWork() {
    setSelectedWork(null);
    setComment("");
    setScore("");
    setError("");
  }

  async function saveGrade() {
    if (!selectedWork) return;

    const numericScore =
      score === ""
        ? null
        : Number(score);

    if (
      numericScore !== null &&
      (!Number.isInteger(numericScore) ||
        numericScore < 0 ||
        (selectedWork.max_score !== null &&
          numericScore >
            selectedWork.max_score))
    ) {
      setError(
        selectedWork.max_score !== null
          ? `Балл должен быть от 0 до ${selectedWork.max_score}.`
          : "Введите корректный балл."
      );
      return;
    }

    setSaving(true);
    setError("");

    try {
      const {
        data,
        error: updateError,
      } = await supabase
        .from("student_answers")
        .update({
          teacher_comment:
            comment.trim() || null,
          score: numericScore,
        })
        .eq("id", selectedWork.id)
        .select(`
          id,
          student_id,
          task_id,
          answer,
          file_url,
          teacher_comment,
          score,
          submitted_at,
          level
        `)
        .single();

      if (updateError) {
        setError(updateError.message);
        return;
      }

      const updatedWork: Work = {
        ...selectedWork,
        ...data,
      };

      setWorks((prev) =>
        prev.map((work) =>
          work.id === updatedWork.id
            ? updatedWork
            : work
        )
      );

      setSelectedWork(updatedWork);
      setComment(
        updatedWork.teacher_comment || ""
      );
      setScore(
        updatedWork.score !== null
          ? String(updatedWork.score)
          : ""
      );
    } catch (err) {
      console.error(err);
      setError(
        "Не удалось сохранить оценку."
      );
    } finally {
      setSaving(false);
    }
  }

  async function openFile(
    filePath: string
  ) {
    const {
      data,
      error: fileError,
    } = await supabase.storage
      .from("student-answers")
      .createSignedUrl(
        filePath,
        3600
      );

    if (fileError) {
      setError(
        "Не удалось открыть файл: " +
          fileError.message
      );
      return;
    }

    window.open(
      data.signedUrl,
      "_blank"
    );
  }

  const filteredWorks =
    works.filter((work) => {
      if (filter === "pending") {
        return work.score === null;
      }

      if (filter === "checked") {
        return work.score !== null;
      }

      return true;
    });

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#070D19] text-slate-400">
        Загрузка работ...
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-[#070D19] text-slate-100 p-8">
      <div className="max-w-7xl mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">
            Работы учеников
          </h1>

          <p className="text-slate-400 mt-2">
            Проверка и оценивание работ
          </p>
        </div>

        {error && !selectedWork && (
          <div className="mb-5 rounded-xl border border-red-900/50 bg-red-950/30 p-4 text-red-400">
            {error}
          </div>
        )}

        <div className="flex gap-2 mb-5">
          <button
            type="button"
            onClick={() =>
              setFilter("all")
            }
            className={`px-4 py-2 rounded-xl ${
              filter === "all"
                ? "bg-blue-600 text-white"
                : "bg-[#1E293B] text-slate-300"
            }`}
          >
            Все
          </button>

          <button
            type="button"
            onClick={() =>
              setFilter("pending")
            }
            className={`px-4 py-2 rounded-xl ${
              filter === "pending"
                ? "bg-blue-600 text-white"
                : "bg-[#1E293B] text-slate-300"
            }`}
          >
            На проверке
          </button>

          <button
            type="button"
            onClick={() =>
              setFilter("checked")
            }
            className={`px-4 py-2 rounded-xl ${
              filter === "checked"
                ? "bg-blue-600 text-white"
                : "bg-[#1E293B] text-slate-300"
            }`}
          >
            Проверенные
          </button>
        </div>

        <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl overflow-hidden">

          {filteredWorks.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              Работ нет.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-800">
                  <tr className="text-left text-slate-400">
                    <th className="px-5 py-4">
                      Ученик
                    </th>

                    <th className="px-5 py-4">
                      Класс
                    </th>

                    <th className="px-5 py-4">
                      Кейс
                    </th>

                    <th className="px-5 py-4">
                      Уровень
                    </th>

                    <th className="px-5 py-4">
                      Статус
                    </th>

                    <th className="px-5 py-4">
                      Дата
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredWorks.map(
                    (work) => (
                      <tr
                        key={work.id}
                        onClick={() =>
                          openWork(work)
                        }
                        className="border-b border-slate-800/70 hover:bg-[#111C31] cursor-pointer transition-colors"
                      >
                        <td className="px-5 py-4 text-white font-medium">
                          {
                            work.student
                              .full_name
                          }
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {
                            work.student
                              .class_name
                          }
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {
                            work.case_title
                          }
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {LEVEL_LABELS[
                            work.level || ""
                          ] ||
                            work.level ||
                            "—"}
                        </td>

                        <td className="px-5 py-4">
                          {work.score ===
                          null ? (
                            <span className="text-amber-400">
                              На проверке
                            </span>
                          ) : (
                            <span className="text-green-400">
                              Проверено
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4 text-slate-400">
                          {work.submitted_at
                            ? new Date(
                                work.submitted_at
                              ).toLocaleDateString(
                                "ru-RU"
                              )
                            : "—"}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selectedWork && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-6 z-50">
            <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#0F172A] border border-slate-800 rounded-2xl p-7">

              <div className="flex items-start justify-between gap-4 mb-7">
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    Работа ученика
                  </h2>

                  <p className="text-slate-400 mt-2">
                    {
                      selectedWork.student
                        .full_name
                    }
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeWork}
                  className="text-slate-400 hover:text-white text-xl"
                >
                  ×
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-7">

                <div>
                  <p className="text-xs text-slate-500">
                    Класс
                  </p>

                  <p className="text-slate-200 mt-1">
                    {
                      selectedWork
                        .student
                        .class_name
                    }
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Кейс
                  </p>

                  <p className="text-slate-200 mt-1">
                    {
                      selectedWork.case_title
                    }
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Уровень
                  </p>

                  <p className="text-slate-200 mt-1">
                    {LEVEL_LABELS[
                      selectedWork
                        .level || ""
                    ] ||
                      selectedWork.level ||
                      "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Дата
                  </p>

                  <p className="text-slate-200 mt-1">
                    {selectedWork.submitted_at
                      ? new Date(
                          selectedWork.submitted_at
                        ).toLocaleDateString(
                          "ru-RU"
                        )
                      : "—"}
                  </p>
                </div>

              </div>

              <section className="mb-6">
                <h3 className="text-sm font-semibold text-white mb-2">
                  Ответ ученика
                </h3>

                <div className="bg-[#070D19] border border-slate-800 rounded-xl p-5 text-slate-300 whitespace-pre-wrap min-h-[120px]">
                  {selectedWork.answer ||
                    "Ответ не указан."}
                </div>
              </section>

              {selectedWork.file_url && (
                <section className="mb-6">
                  <h3 className="text-sm font-semibold text-white mb-2">
                    Прикреплённый файл
                  </h3>

                  <button
                    type="button"
                    onClick={() =>
                      openFile(
                        selectedWork.file_url!
                      )
                    }
                    className="text-blue-400 hover:text-blue-300 text-sm"
                  >
                    📎 Открыть файл
                  </button>
                </section>
              )}

              <section className="border-t border-slate-800 pt-6">

                <h3 className="text-lg font-semibold text-white mb-4">
                  Проверка
                </h3>

                <label className="block text-sm text-slate-300 mb-2">
                  Комментарий учителя
                </label>

                <textarea
                  value={comment}
                  onChange={(e) =>
                    setComment(
                      e.target.value
                    )
                  }
                  rows={5}
                  placeholder="Введите комментарий..."
                  className="w-full rounded-xl bg-[#070D19] border border-slate-700 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500 resize-y"
                />

                <label className="block text-sm text-slate-300 mt-5 mb-2">
                  Балл
                  {selectedWork.max_score !==
                    null &&
                    ` (максимум ${selectedWork.max_score})`}
                </label>

                <input
                  type="number"
                  min="0"
                  max={
                    selectedWork.max_score ??
                    undefined
                  }
                  value={score}
                  onChange={(e) =>
                    setScore(
                      e.target.value
                    )
                  }
                  className="w-full rounded-xl bg-[#070D19] border border-slate-700 px-4 py-3 text-white outline-none focus:border-blue-500"
                />

                {error && (
                  <p className="text-red-400 text-sm mt-3">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-3 mt-6">

                  <button
                    type="button"
                    onClick={closeWork}
                    className="px-5 py-3 rounded-xl bg-[#1E293B] text-slate-300 hover:bg-slate-700"
                  >
                    Закрыть
                  </button>

                  <button
                    type="button"
                    onClick={saveGrade}
                    disabled={saving}
                    className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold"
                  >
                    {saving
                      ? "Сохраняем..."
                      : "Сохранить оценку"}
                  </button>

                </div>

              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}