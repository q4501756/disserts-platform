"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

interface ClassItem {
  id: number;
  name: string;
}

interface Student {
  id: number;
  full_name: string;
  class_id: number;
}

interface CaseItem {
  id: number;
  title: string;
}

interface Answer {
  id: number;
  student_id: number;
  task_id: number;
  level: string | null;
  score: number | null;
  submitted_at: string | null;
  case_id: number | null;
}

const LEVELS = [
  {
    value: "basic",
    label: "Базовый",
    color: "bg-red-500",
    textColor: "text-red-400",
  },
  {
    value: "research",
    label: "Исследовательский",
    color: "bg-orange-500",
    textColor: "text-orange-400",
  },
  {
    value: "advanced",
    label: "Продвинутый",
    color: "bg-yellow-400",
    textColor: "text-yellow-400",
  },
  {
    value: "project",
    label: "Проектный",
    color: "bg-emerald-500",
    textColor: "text-emerald-400",
  },
];

function levelIndex(level: string | null) {
  return LEVELS.findIndex((item) => item.value === level);
}

function levelLabel(level: string | null) {
  return (
    LEVELS.find((item) => item.value === level)?.label ||
    "Не выполнен"
  );
}

function getLevelColor(level: string | null) {
  return (
    LEVELS.find((item) => item.value === level)?.textColor ||
    "text-slate-500"
  );
}

export default function AnalyticsPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] =
    useState<number | null>(null);

  const [students, setStudents] = useState<Student[]>([]);
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (selectedClassId !== null) {
      loadAnalytics(selectedClassId);
    }
  }, [selectedClassId]);

  async function loadClasses() {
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

      const { data: teacher, error: teacherError } =
        await supabase
          .from("teachers")
          .select("id")
          .eq("auth_id", user.id)
          .single();

      if (teacherError || !teacher) {
        setError("Профиль учителя не найден.");
        return;
      }

      const { data, error: classesError } =
        await supabase
          .from("classes")
          .select("id, name")
          .eq("teacher_id", teacher.id)
          .order("name");

      if (classesError) {
        setError(classesError.message);
        return;
      }

      setClasses(data ?? []);

      if (data && data.length > 0) {
        setSelectedClassId(data[0].id);
      }
    } catch (err) {
      console.error(err);
      setError("Не удалось загрузить классы.");
    } finally {
      setLoading(false);
    }
  }

  async function loadAnalytics(classId: number) {
    setLoading(true);
    setError("");

    try {
      // --------------------------------------------------
      // Ученики
      // --------------------------------------------------

      const { data: studentData, error: studentError } =
        await supabase
          .from("students")
          .select("id, full_name, class_id")
          .eq("class_id", classId)
          .order("full_name");

      if (studentError) {
        setError(studentError.message);
        return;
      }

      const studentIds = (studentData ?? []).map(
        (student) => student.id
      );

      setStudents(studentData ?? []);

      // --------------------------------------------------
      // Кейсы, назначенные классу
      // --------------------------------------------------

      const { data: assignments, error: assignmentError } =
        await supabase
          .from("case_assignments")
          .select("case_id")
          .eq("class_id", classId);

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

      if (caseIds.length === 0) {
        setCases([]);
        setAnswers([]);
        return;
      }

      const { data: caseData, error: caseError } =
        await supabase
          .from("cases")
          .select("id, title")
          .in("id", caseIds)
          .order("id");

      if (caseError) {
        setError(caseError.message);
        return;
      }

      setCases(caseData ?? []);

      // --------------------------------------------------
      // Ответы
      // --------------------------------------------------

      if (studentIds.length === 0) {
        setAnswers([]);
        return;
      }

      const { data: answerData, error: answerError } =
        await supabase
          .from("student_answers")
          .select(`
            id,
            student_id,
            task_id,
            level,
            score,
            submitted_at,
            tasks (
              case_id
            )
          `)
          .in("student_id", studentIds)
          .order("submitted_at", {
            ascending: false,
          });

      if (answerError) {
        setError(answerError.message);
        return;
      }

      const formattedAnswers: Answer[] =
        (answerData ?? []).map((item: any) => ({
          id: item.id,
          student_id: item.student_id,
          task_id: item.task_id,
          level: item.level,
          score: item.score,
          submitted_at: item.submitted_at,
          case_id: item.tasks?.case_id ?? null,
        }));

      setAnswers(formattedAnswers);
    } catch (err) {
      console.error(err);
      setError("Не удалось загрузить аналитику.");
    } finally {
      setLoading(false);
    }
  }

  // ======================================================
  // ВСПОМОГАТЕЛЬНЫЕ ДАННЫЕ
  // ======================================================

  /*
   * Ответы конкретного ученика по конкретному кейсу.
   */
  function getStudentCaseAnswers(
    studentId: number,
    caseId: number
  ) {
    return answers.filter(
      (answer) =>
        answer.student_id === studentId &&
        answer.case_id === caseId
    );
  }

  /*
   * Максимальный достигнутый уровень ученика
   * именно в конкретном кейсе.
   */
  function getStudentCaseLevel(
    studentId: number,
    caseId: number
  ) {
    const caseAnswers = getStudentCaseAnswers(
      studentId,
      caseId
    );

    let maxLevel: string | null = null;

    for (const answer of caseAnswers) {
      if (!answer.level) continue;

      if (
        maxLevel === null ||
        levelIndex(answer.level) >
          levelIndex(maxLevel)
      ) {
        maxLevel = answer.level;
      }
    }

    return maxLevel;
  }

  /*
   * Есть ли у ученика вообще ответ по кейсу.
   */
  function hasStudentCompletedCase(
    studentId: number,
    caseId: number
  ) {
    return answers.some(
      (answer) =>
        answer.student_id === studentId &&
        answer.case_id === caseId
    );
  }

  // ======================================================
  // 1. ВЫПОЛНЕНО
  // Количество кейсов, по которым есть ответ
  // ======================================================

  const studentAnalytics = useMemo(() => {
    return students.map((student) => {
      const completedCases = cases.filter(
        (caseItem) =>
          hasStudentCompletedCase(
            student.id,
            caseItem.id
          )
      ).length;

      // Все проверенные оценки ученика
      const scoredAnswers = answers.filter(
        (answer) =>
          answer.student_id === student.id &&
          answer.score !== null
      );

      // Среднее, переведённое из 10-балльной в 100-балльную
      const averageScore =
        scoredAnswers.length > 0
          ? scoredAnswers.reduce(
              (sum, answer) =>
                sum + ((answer.score ?? 0) * 10),
              0
            ) / scoredAnswers.length
          : null;

      return {
        ...student,
        completedCases,
        averageScore,
      };
    });
  }, [students, cases, answers]);

  // ======================================================
  // 2. ПО КАЖДОМУ КЕЙСУ
  // уровень + балл ученика
  // ======================================================

  const caseStudentData = useMemo(() => {
    return cases.map((caseItem) => {
      const studentsData = students.map((student) => {
        const caseAnswers =
          getStudentCaseAnswers(
            student.id,
            caseItem.id
          );

        const maxLevel =
          getStudentCaseLevel(
            student.id,
            caseItem.id
          );

        const scoredAnswers =
          caseAnswers.filter(
            (answer) => answer.score !== null
          );

        const bestScore =
          scoredAnswers.length > 0
            ? Math.max(
                ...scoredAnswers.map(
                  (answer) => answer.score ?? 0
                )
              )
            : null;

        return {
          studentId: student.id,
          level: maxLevel,
          score: bestScore,
        };
      });

      return {
        ...caseItem,
        students: studentsData,
      };
    });
  }, [cases, students, answers]);

  // ======================================================
  // 3. СРЕДНИЙ БАЛЛ КЛАССА
  // только проверенные оценки
  // 10 → 100
  // ======================================================

  const scoredAnswers = answers.filter(
    (answer) => answer.score !== null
  );

  const averageClassScore =
    scoredAnswers.length > 0
      ? scoredAnswers.reduce(
          (sum, answer) =>
            sum + ((answer.score ?? 0) * 10),
          0
        ) / scoredAnswers.length
      : null;

  // ======================================================
  // 4. УРОВНИ ВЫПОЛНЕНИЯ КАЖДОГО КЕЙСА
  //
  // 100% = все ученики выбранного класса
  //
  // Уровень считается достигнутым, если ученик
  // дошёл до него или выше.
  // ======================================================

  const caseLevels = useMemo(() => {
    return cases.map((caseItem) => {
      const levels = LEVELS.map((level) => {
        const reachedCount = students.filter(
          (student) => {
            const studentLevel =
              getStudentCaseLevel(
                student.id,
                caseItem.id
              );

            return (
              levelIndex(studentLevel) >=
              levelIndex(level.value)
            );
          }
        ).length;

        const percent =
          students.length > 0
            ? (reachedCount / students.length) * 100
            : 0;

        return {
          ...level,
          count: reachedCount,
          percent,
        };
      });

      return {
        ...caseItem,
        levels,
      };
    });
  }, [cases, students, answers]);

  // ======================================================
  // Загрузка
  // ======================================================

  if (loading && classes.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-[#070D19] text-slate-400">
        Загрузка аналитики...
      </div>
    );
  }

  if (error && classes.length === 0) {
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
      <div className="max-w-7xl mx-auto">

        {/* ================================================= */}
        {/* ЗАГОЛОВОК */}
        {/* ================================================= */}

        <div className="flex items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">
              Аналитика
            </h1>

            <p className="text-slate-400 mt-2">
              Результаты учащихся по кейсам
            </p>
          </div>

          <select
            value={selectedClassId ?? ""}
            onChange={(e) =>
              setSelectedClassId(
                Number(e.target.value)
              )
            }
            className="rounded-xl bg-[#0F172A] border border-slate-700 px-4 py-3 text-white outline-none focus:border-blue-500"
          >
            {classes.map((classItem) => (
              <option
                key={classItem.id}
                value={classItem.id}
              >
                {classItem.name}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-900/50 bg-red-950/30 p-4 text-red-400">
            {error}
          </div>
        )}

        {/* ================================================= */}
        {/* 1. ВЫПОЛНЕНО + СРЕДНИЙ БАЛЛ */}
        {/* ================================================= */}

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">

          <div className="bg-[#0F172A] border border-slate-800 rounded-2xl p-5">
            <p className="text-sm text-slate-400">
              Выполнено
            </p>

            <p className="text-3xl font-bold text-white mt-2">
              {studentAnalytics.reduce(
                (sum, student) =>
                  sum + student.completedCases,
                0
              )}
            </p>

            <p className="text-xs text-slate-500 mt-2">
              ответов по кейсам у учеников
            </p>
          </div>

          <div className="bg-[#0F172A] border border-slate-800 rounded-2xl p-5">
            <p className="text-sm text-slate-400">
              Средний балл
            </p>

            <p className="text-3xl font-bold text-white mt-2">
              {averageClassScore !== null
                ? `${averageClassScore.toFixed(1)}%`
                : "—"}
            </p>

            <p className="text-xs text-slate-500 mt-2">
              только проверенные оценки
            </p>
          </div>

        </section>

        {/* ================================================= */}
        {/* 2. КЕЙСЫ: УРОВЕНЬ + БАЛЛ */}
        {/* ================================================= */}

        <section className="bg-[#0F172A] border border-slate-800 rounded-2xl overflow-hidden mb-8">

          <div className="p-6 border-b border-slate-800">
            <h2 className="text-xl font-semibold text-white">
              Кейсы
            </h2>

            <p className="text-sm text-slate-400 mt-1">
              Уровень и результат ученика по каждому кейсу
            </p>
          </div>

          {students.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              В этом классе пока нет учеников.
            </div>
          ) : cases.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              В этом классе пока нет назначенных кейсов.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full text-sm min-w-[900px]">

                <thead className="border-b border-slate-800">
                  <tr className="text-left text-slate-400">

                    <th className="px-6 py-4">
                      Ученик
                    </th>

                    <th className="px-6 py-4">
                      Выполнено
                    </th>

                    {cases.map((caseItem, index) => (
                      <th
                        key={caseItem.id}
                        className="px-6 py-4"
                      >
                        <div className="whitespace-nowrap">
                          Кейс {index + 1}
                        </div>

                        <div className="text-xs text-slate-500 font-normal mt-1 max-w-[180px] truncate">
                          {caseItem.title}
                        </div>
                      </th>
                    ))}

                    <th className="px-6 py-4">
                      Средний балл
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {studentAnalytics.map((student) => (

                    <tr
                      key={student.id}
                      className="border-b border-slate-800/70 hover:bg-[#111C31]"
                    >

                      <td className="px-6 py-4 font-medium text-white whitespace-nowrap">
                        {student.full_name}
                      </td>

                      <td className="px-6 py-4 text-slate-300">
                        {student.completedCases}/
                        {cases.length}
                      </td>

                      {cases.map((caseItem) => {

                        const caseData =
                          caseStudentData.find(
                            (item) =>
                              item.id ===
                              caseItem.id
                          );

                        const studentCase =
                          caseData?.students.find(
                            (item) =>
                              item.studentId ===
                              student.id
                          );

                        return (
                          <td
                            key={caseItem.id}
                            className="px-6 py-4"
                          >

                            {studentCase?.level ? (
                              <div>
                                <div
                                  className={`font-medium ${getLevelColor(
                                    studentCase.level
                                  )}`}
                                >
                                  {levelLabel(
                                    studentCase.level
                                  )}
                                </div>

                                <div className="text-xs text-slate-400 mt-1">
                                  {studentCase.score !== null
                                    ? `${studentCase.score * 10}%`
                                    : "Не проверен"}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-600">
                                —
                              </span>
                            )}

                          </td>
                        );
                      })}

                      <td className="px-6 py-4 text-slate-300">
                        {student.averageScore !== null
                          ? `${student.averageScore.toFixed(
                              1
                            )}%`
                          : "—"}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>
          )}

        </section>

        {/* ================================================= */}
        {/* 4. УРОВНИ КАЖДОГО КЕЙСА */}
        {/* ================================================= */}

        <section className="space-y-6">

          {caseLevels.map((caseItem, index) => (

            <div
              key={caseItem.id}
              className="bg-[#0F172A] border border-slate-800 rounded-2xl p-6"
            >

              <div className="mb-6">

                <h2 className="text-xl font-semibold text-white">
                  Кейс {index + 1}. {caseItem.title}
                </h2>

                <p className="text-sm text-slate-400 mt-1">
                  Доля учеников класса, достигших уровня
                </p>

              </div>

              <div className="space-y-5">

                {caseItem.levels.map((level) => (

                  <div key={level.value}>

                    <div className="flex items-center justify-between mb-2">

                      <span
                        className={`font-medium ${level.textColor}`}
                      >
                        {level.label}
                      </span>

                      <span className="text-white font-semibold">
                        {level.percent.toFixed(0)}%
                      </span>

                    </div>

                    <div className="h-3 bg-[#070D19] rounded-full overflow-hidden">

                      <div
                        className={`h-full ${level.color} rounded-full transition-all`}
                        style={{
                          width: `${level.percent}%`,
                        }}
                      />

                    </div>

                    <div className="text-xs text-slate-500 mt-1">
                      {level.count} из {students.length} учеников
                    </div>

                  </div>

                ))}

              </div>

            </div>

          ))}

        </section>

      </div>
    </div>
  );
}