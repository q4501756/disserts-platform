"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Student {
  id: number;
  class_id: number;
  full_name: string;
  student_code: string;
}

interface CaseItem {
  id: number;
  title: string;
  deadline: string | null;
  section: string | null;
  case_type: string;
  problem_situation: string | null;
  problem_question: string | null;
  goal: string | null;
  materials: string | null;
  tasks: string | null;
  research_process: string | null;
  expected_result: string | null;
  difficulty_levels: string | null;
  reflection: string | null;
  basic_level: string | null;
  research_level: string | null;
  advanced_level: string | null;
  project_level: string | null;
}

interface Progress {
  case_id: number;
  status: string | null;
}

interface StudentAnswer {
  id: number;
  task_id: number | null;
  case_id: number | null;
  level: string | null;
  answer: string | null;
  file_url: string | null;
  teacher_comment: string | null;
  score: number | null;
  submitted_at: string | null;
}

const LEVELS = [
  {
    value: "basic",
    label: "Базовый",
  },
  {
    value: "research",
    label: "Исследовательский",
  },
  {
    value: "advanced",
    label: "Продвинутый",
  },
  {
    value: "project",
    label: "Проектный",
  },
];

function levelIndex(level: string | null | undefined) {
  return LEVELS.findIndex((item) => item.value === level);
}

function levelLabel(level: string | null | undefined) {
  return (
    LEVELS.find((item) => item.value === level)?.label ||
    "Не выполнен"
  );
}

function getLevelText(
  caseItem: CaseItem,
  level: string
) {
  switch (level) {
    case "basic":
      return caseItem.basic_level;

    case "research":
      return caseItem.research_level;

    case "advanced":
      return caseItem.advanced_level;

    case "project":
      return caseItem.project_level;

    default:
      return null;
  }
}

export default function StudentPage() {
  const [student, setStudent] =
    useState<Student | null>(null);

  const [cases, setCases] =
    useState<CaseItem[]>([]);

  const [progress, setProgress] =
    useState<Progress[]>([]);

  const [answers, setAnswers] =
    useState<StudentAnswer[]>([]);

  const [selectedCase, setSelectedCase] =
    useState<CaseItem | null>(null);

  const [selectedLevel, setSelectedLevel] =
    useState("basic");

  const [answerText, setAnswerText] =
    useState("");

  const [answerFile, setAnswerFile] =
    useState<File | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  useEffect(() => {
    loadStudentData();
  }, []);

  async function loadStudentData() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setError("Не удалось определить ученика.");
        return;
      }

      const {
        data: studentData,
        error: studentError,
      } = await supabase
        .from("students")
        .select(
          "id, class_id, full_name, student_code"
        )
        .eq("auth_id", user.id)
        .single();

      if (studentError || !studentData) {
        setError("Профиль ученика не найден.");
        return;
      }

      setStudent(studentData);

      const {
        data: assignments,
        error: assignmentError,
      } = await supabase
        .from("case_assignments")
        .select("case_id, deadline")
        .eq("class_id", studentData.class_id);

      if (assignmentError) {
        setError(assignmentError.message);
        return;
      }

      const caseIds = [
        ...new Set(
          (assignments ?? []).map(
            (item) => item.case_id
          )
        ),
      ];

      const deadlines = new Map(
        (assignments ?? []).map((item) => [
          item.case_id,
          item.deadline,
        ])
      );

      if (caseIds.length === 0) {
        setCases([]);
        setProgress([]);
        setAnswers([]);
        return;
      }

      const [
        {
          data: caseData,
          error: caseError,
        },
        {
          data: progressData,
          error: progressError,
        },
        {
          data: answerData,
          error: answerError,
        },
      ] = await Promise.all([
        supabase
          .from("cases")
          .select(
            `
            id,
            title,
            section,
            case_type,
            problem_situation,
            problem_question,
            goal,
            materials,
            tasks,
            research_process,
            expected_result,
            difficulty_levels,
            reflection,
            basic_level,
            research_level,
            advanced_level,
            project_level
          `
          )
          .in("id", caseIds)
          .order("id"),

        supabase
          .from("case_progress")
          .select("case_id, status")
          .eq("student_id", studentData.id),

        supabase
          .from("student_answers")
          .select(`
            id,
            task_id,
            level,
            answer,
            file_url,
            teacher_comment,
            score,
            submitted_at,
            tasks (
              case_id
            )
          `)
          .eq("student_id", studentData.id)
          .order("submitted_at", {
            ascending: false,
          }),
      ]);

      if (caseError) {
        setError(caseError.message);
        return;
      }

      if (progressError) {
        setError(progressError.message);
        return;
      }

      if (answerError) {
        setError(answerError.message);
        return;
      }

      setCases(
        (caseData ?? []).map((item) => ({
          ...item,
          deadline:
            deadlines.get(item.id) ?? null,
        }))
      );

      setProgress(progressData ?? []);

      const formattedAnswers =
        (answerData ?? []).map((item: any) => ({
          id: item.id,
          task_id: item.task_id,
          case_id: item.tasks?.case_id ?? null,
          level: item.level,
          answer: item.answer,
          file_url: item.file_url,
          teacher_comment:
            item.teacher_comment,
          score: item.score,
          submitted_at:
            item.submitted_at,
        }));

      setAnswers(formattedAnswers);
    } catch (err) {
      console.error(err);
      setError(
        "Не удалось загрузить кабинет ученика."
      );
    } finally {
      setLoading(false);
    }
  }

  function getProgress(caseId: number) {
    return (
      progress.find(
        (item) => item.case_id === caseId
      )?.status || "not_started"
    );
  }

  function getAnswersForCase(caseId: number) {
    return answers.filter(
      (item) => item.case_id === caseId
    );
  }

  function getAnswer(
    caseId: number,
    level: string
  ) {
    return answers.find(
      (item) =>
        item.case_id === caseId &&
        item.level === level
    );
  }

  function openCase(caseItem: CaseItem) {
    setSelectedCase(caseItem);
    setError("");
    setAnswerFile(null);

    const currentStatus =
      getProgress(caseItem.id);

    const currentIndex =
      levelIndex(currentStatus);

    const nextIndex =
      currentIndex >= 0
        ? Math.min(
            currentIndex + 1,
            LEVELS.length - 1
          )
        : 0;

    const nextLevel =
      LEVELS[nextIndex].value;

    setSelectedLevel(nextLevel);

    const existingAnswer = getAnswer(
      caseItem.id,
      nextLevel
    );

    setAnswerText(
      existingAnswer?.answer || ""
    );
  }

  function changeLevel(level: string) {
    if (!selectedCase) return;

    setSelectedLevel(level);
    setAnswerFile(null);

    const existingAnswer = getAnswer(
      selectedCase.id,
      level
    );

    setAnswerText(
      existingAnswer?.answer || ""
    );
  }

  async function saveAnswer() {
    if (!student || !selectedCase) return;

    const text = answerText.trim();

    if (!text) {
      setError("Введите ответ.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      // Находим задание этого кейса
      const {
        data: task,
        error: taskError,
      } = await supabase
        .from("tasks")
        .select("id")
        .eq("case_id", selectedCase.id)
        .order("id", {
          ascending: true,
        })
        .limit(1)
        .maybeSingle();

      if (taskError) {
        setError(taskError.message);
        return;
      }

      if (!task) {
        setError(
          "Для этого кейса пока не создано задание."
        );
        return;
      }

      const {
        data: existingAnswer,
        error: existingAnswerError,
      } = await supabase
        .from("student_answers")
        .select(`
          id,
          task_id,
          level,
          answer,
          file_url,
          teacher_comment,
          score,
          submitted_at
        `)
        .eq("student_id", student.id)
        .eq("task_id", task.id)
        .eq("level", selectedLevel)
        .maybeSingle();

      if (existingAnswerError) {
        setError(existingAnswerError.message);
        return;
      }

      let fileUrl =
        existingAnswer?.file_url || null;

      // Если выбран новый файл
      if (answerFile) {
        // Удаляем старый файл
       if (existingAnswer?.file_url) {
  const { error: deleteError } = await supabase.storage
    .from("student-answers")
    .remove([existingAnswer.file_url]);

  if (deleteError) {
    console.error("Ошибка удаления файла:", deleteError);
    setError(
      "Не удалось удалить старый файл: " +
        deleteError.message
    );
    return;
  }
}

        const filePath =
          `${student.id}/${selectedCase.id}/${selectedLevel}/${Date.now()}-${answerFile.name}`;

        const {
          error: uploadError,
        } = await supabase.storage
          .from("student-answers")
          .upload(
            filePath,
            answerFile
          );

        if (uploadError) {
          setError(
            "Не удалось загрузить файл: " +
              uploadError.message
          );
          return;
        }

        fileUrl = filePath;
      }

      let savedAnswer:
        | StudentAnswer
        | null = null;

      // Обновляем существующий ответ
      if (existingAnswer) {
        const {
          data,
          error,
        } = await supabase
          .from("student_answers")
          .update({
            task_id: task.id,
            answer: text,
            file_url: fileUrl,
            submitted_at:
              new Date().toISOString(),
          })
          .eq("id", existingAnswer.id)
          .eq("student_id", student.id)
          .eq("task_id", task.id)
          .eq("level", selectedLevel)
          .select(`
            id,
            task_id,
            level,
            answer,
            file_url,
            teacher_comment,
            score,
            submitted_at
          `)
          .single();

        if (error) {
          setError(error.message);
          return;
        }

        savedAnswer = {
          ...data,
          case_id: selectedCase.id,
        };
      }

      // Создаём новый ответ
      else {
        const {
          data,
          error,
        } = await supabase
          .from("student_answers")
          .insert({
            student_id: student.id,
            task_id: task.id,
            level: selectedLevel,
            answer: text,
            file_url: fileUrl,
          })
          .select(`
            id,
            task_id,
            level,
            answer,
            file_url,
            teacher_comment,
            score,
            submitted_at
          `)
          .single();

        if (error) {
          setError(error.message);
          return;
        }

        savedAnswer = {
          ...data,
          case_id: selectedCase.id,
        };
      }

      // Обновляем ответ на странице
      if (savedAnswer) {
        setAnswers((prev) => {
          const filtered = prev.filter(
            (item) =>
              item.id !==
              savedAnswer!.id
          );

          return [
            savedAnswer!,
            ...filtered,
          ];
        });
      }

      setAnswerFile(null);

      // Обновляем прогресс
      const currentStatus =
        getProgress(selectedCase.id);

      if (
        levelIndex(selectedLevel) >
        levelIndex(currentStatus)
      ) {
        const existingProgress =
          progress.find(
            (item) =>
              item.case_id ===
              selectedCase.id
          );

        if (existingProgress) {
          const {
            data,
            error,
          } = await supabase
            .from("case_progress")
            .update({
              status: selectedLevel,
            })
            .eq(
              "case_id",
              selectedCase.id
            )
            .eq(
              "student_id",
              student.id
            )
            .select(
              "case_id, status"
            )
            .single();

          if (error) {
            setError(error.message);
            return;
          }

          setProgress((prev) =>
            prev.map((item) =>
              item.case_id ===
              selectedCase.id
                ? data
                : item
            )
          );
        } else {
          const {
            data,
            error,
          } = await supabase
            .from("case_progress")
            .insert({
              case_id: selectedCase.id,
              student_id: student.id,
              status: selectedLevel,
            })
            .select(
              "case_id, status"
            )
            .single();

          if (error) {
            setError(error.message);
            return;
          }

          setProgress((prev) => [
            ...prev,
            data,
          ]);
        }
      }
    } catch (err) {
      console.error(err);
      setError(
        "Не удалось сохранить ответ."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#070D19] text-slate-400">
        Загрузка кабинета...
      </div>
    );
  }

  if (error && !student) {
    return (
      <div className="h-full flex items-center justify-center bg-[#070D19] p-6">
        <div className="text-red-400">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-[#070D19] text-slate-100 p-8">
      <div className="max-w-6xl mx-auto">

        {!selectedCase ? (
          <>
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-white">
                Кабинет ученика
              </h1>

              <p className="text-slate-400 mt-2">
                {student?.full_name}
                {student?.student_code
                  ? ` · ${student.student_code}`
                  : ""}
              </p>
            </div>

            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6 mb-8">
              <h2 className="text-lg font-semibold text-white">
                Мои кейсы
              </h2>

              {cases.length === 0 ? (
                <p className="text-slate-500 mt-4">
                  Вам пока не назначены кейсы.
                </p>
              ) : (
                <div className="grid gap-4 mt-5">
                  {cases.map((caseItem) => {
                    const status =
                      getProgress(
                        caseItem.id
                      );

                    return (
                      <div
                        key={caseItem.id}
                        className="bg-[#070D19] border border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4"
                      >
                        <div>
                          <h3 className="text-lg font-semibold text-white">
                            {caseItem.title}
                          </h3>

                          {caseItem.deadline && (
                            <p className="text-sm text-slate-400 mt-2">
                              Срок сдачи:{" "}
                              <span className="text-amber-400">
                                {new Date(
                                  caseItem.deadline
                                ).toLocaleDateString(
                                  "ru-RU"
                                )}
                              </span>
                            </p>
                          )}

                          {caseItem.section && (
                            <p className="text-sm text-slate-500 mt-1">
                              {caseItem.section}
                            </p>
                          )}

                          <p className="text-sm text-slate-400 mt-3">
                            Максимальный уровень:{" "}
                            <span className="text-blue-400">
                              {levelLabel(
                                status
                              )}
                            </span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            openCase(
                              caseItem
                            )
                          }
                          className="shrink-0 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-3 font-semibold text-white transition-colors"
                        >
                          Открыть
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                setSelectedCase(null);
                setAnswerFile(null);
                setError("");
              }}
              className="text-slate-400 hover:text-white mb-6"
            >
              ← Назад к кейсам
            </button>

            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-7">

              <div className="mb-8">
                <h1 className="text-3xl font-bold text-white">
                  {selectedCase.title}
                </h1>

                {selectedCase.section && (
                  <p className="text-slate-500 mt-2">
                    {selectedCase.section}
                  </p>
                )}
              </div>

              {selectedCase.problem_situation && (
                <section className="mb-7">
                  <h2 className="text-lg font-semibold text-white mb-2">
                    Проблемная ситуация
                  </h2>

                  <p className="text-slate-300 whitespace-pre-wrap">
                    {
                      selectedCase.problem_situation
                    }
                  </p>
                </section>
              )}

              {selectedCase.problem_question && (
                <section className="mb-7">
                  <h2 className="text-lg font-semibold text-white mb-2">
                    Проблемный вопрос
                  </h2>

                  <p className="text-slate-300 whitespace-pre-wrap">
                    {
                      selectedCase.problem_question
                    }
                  </p>
                </section>
              )}

              {selectedCase.goal && (
                <section className="mb-7">
                  <h2 className="text-lg font-semibold text-white mb-2">
                    Цель
                  </h2>

                  <p className="text-slate-300 whitespace-pre-wrap">
                    {selectedCase.goal}
                  </p>
                </section>
              )}

              <section className="border-t border-slate-800 pt-7">

                <h2 className="text-xl font-semibold text-white mb-4">
                  Моя работа
                </h2>

                <label className="block text-sm text-slate-300 mb-2">
                  Уровень
                </label>

                <select
                  value={selectedLevel}
                  onChange={(e) =>
                    changeLevel(
                      e.target.value
                    )
                  }
                  className="w-full rounded-xl bg-[#070D19] border border-slate-700 px-4 py-3 text-white outline-none focus:border-blue-500"
                >
                  {LEVELS.map((level) => {
                    const answer =
                      getAnswer(
                        selectedCase.id,
                        level.value
                      );

                    return (
                      <option
                        key={level.value}
                        value={level.value}
                      >
                        {level.label}
                        {answer
                          ? " — ответ сохранён"
                          : ""}
                      </option>
                    );
                  })}
                </select>

                <div className="mt-5 bg-[#070D19] border border-slate-800 rounded-xl p-5">
                  <h3 className="font-semibold text-white mb-3">
                    Задание уровня
                  </h3>

                  <p className="text-slate-300 whitespace-pre-wrap">
                    {getLevelText(
                      selectedCase,
                      selectedLevel
                    ) ||
                      "Описание уровня пока не добавлено."}
                  </p>
                </div>

                <label className="block text-sm text-slate-300 mt-6 mb-2">
                  Ваш ответ
                </label>

                <div className="mt-3 flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-slate-200 cursor-pointer transition-colors">
                    <span>
                      📎 Прикрепить файл
                    </span>

                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const file =
                          e.target.files?.[0];

                        if (file) {
                          setAnswerFile(file);
                        }

                        e.target.value = "";
                      }}
                    />
                  </label>

                  <span className="text-xs text-slate-500">
                    Можно прикрепить только 1 файл
                  </span>
                </div>

                <textarea
                  value={answerText}
                  onChange={(e) =>
                    setAnswerText(
                      e.target.value
                    )
                  }
                  rows={10}
                  placeholder="Введите свой ответ..."
                  className="w-full rounded-xl bg-[#070D19] border border-slate-700 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-blue-500 resize-y"
                />

                {(answerFile ||
                  getAnswer(
                    selectedCase.id,
                    selectedLevel
                  )?.file_url) && (
                  <div className="mt-3 rounded-xl bg-[#070D19] border border-slate-800 p-4">
                    <p className="text-sm text-slate-400 mb-2">
                      Прикреплённый файл
                    </p>

                    {answerFile ? (
                      <p className="text-blue-400 text-sm">
                        📎 {answerFile.name}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          const fileUrl =
                            getAnswer(
                              selectedCase.id,
                              selectedLevel
                            )?.file_url;

                          if (!fileUrl) {
                            return;
                          }

                          const {
                            data,
                            error,
                          } =
                            await supabase.storage
                              .from(
                                "student-answers"
                              )
                              .createSignedUrl(
                                fileUrl,
                                3600
                              );

                          if (error) {
                            setError(
                              "Не удалось открыть файл: " +
                                error.message
                            );
                            return;
                          }

                          window.open(
                            data.signedUrl,
                            "_blank"
                          );
                        }}
                        className="text-blue-400 hover:text-blue-300 text-sm"
                      >
                        📎 Открыть файл
                      </button>
                    )}
                  </div>
                )}

                {error && (
                  <p className="text-red-400 text-sm mt-3">
                    {error}
                  </p>
                )}

                <div className="flex justify-end mt-5">
                  <button
                    type="button"
                    onClick={saveAnswer}
                    disabled={saving}
                    className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-6 py-3 font-semibold text-white transition-colors"
                  >
                    {saving
                      ? "Сохраняем..."
                      : "Сохранить ответ"}
                  </button>
                </div>

              </section>

              <section className="border-t border-slate-800 mt-8 pt-7">
                <h2 className="text-xl font-semibold text-white mb-4">
                  Мои ответы
                </h2>

                {getAnswersForCase(
                  selectedCase.id
                ).length === 0 ? (
                  <p className="text-slate-500">
                    Ответов пока нет.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {LEVELS.map(
                      (level) => {
                        const answer =
                          getAnswer(
                            selectedCase.id,
                            level.value
                          );

                        if (!answer) {
                          return null;
                        }

                        return (
                          <div
                            key={
                              level.value
                            }
                            className="border border-slate-800 rounded-xl p-4"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-medium text-white">
                                {level.label}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  changeLevel(
                                    level.value
                                  )
                                }
                                className="text-sm text-blue-400 hover:text-blue-300"
                              >
                                Открыть
                              </button>
                            </div>

                            <p className="text-slate-400 text-sm mt-2 whitespace-pre-wrap">
                              {answer.answer}
                            </p>

                            {answer.teacher_comment && (
                              <div className="mt-3 pt-3 border-t border-slate-800">
                                <p className="text-xs text-slate-500">
                                  Комментарий учителя
                                </p>

                                <p className="text-sm text-slate-300 mt-1">
                                  {
                                    answer.teacher_comment
                                  }
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      }
                    )}
                  </div>
                )}
              </section>

              <div className="mt-8 pt-6 border-t border-slate-800">
                <p className="text-sm text-slate-400">
                  Максимальный выполненный уровень:
                  {" "}
                  <span className="text-blue-400 font-semibold">
                    {levelLabel(
                      getProgress(
                        selectedCase.id
                      )
                    )}
                  </span>
                </p>
              </div>

            </div>
          </>
        )}
      </div>
    </div>
  );
}