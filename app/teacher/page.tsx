"use client";

import { useEffect, useState } from "react";
import { requireRole } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

interface Stats {
  classes: number;
  students: number;
  cases: number;
  assignments: number;
  pending: number;
  checked: number;
}

interface Activity {
  id: number;
  student: string;
  caseTitle: string;
  level: string;
  submittedAt: string | null;
}

interface PendingWork {
  id: number;
  student: string;
  caseTitle: string;
  level: string;
}

const levelLabels: Record<string, string> = {
  basic: "Базовый",
  research: "Исследовательский",
  advanced: "Продвинутый",
  project: "Проектный",
};

export default function TeacherPage() {
  const [stats, setStats] = useState<Stats>({
    classes: 0,
    students: 0,
    cases: 0,
    assignments: 0,
    pending: 0,
    checked: 0,
  });

  const [activity, setActivity] = useState<Activity[]>([]);
  const [pendingWorks, setPendingWorks] = useState<PendingWork[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    requireRole(["teacher", "admin"]);
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return;
      }

      const { data: teacher } = await supabase
        .from("teachers")
        .select("id")
        .eq("auth_id", user.id)
        .single();

      if (!teacher) {
        return;
      }

      // Классы учителя
      const { data: classData } = await supabase
        .from("classes")
        .select("id")
        .eq("teacher_id", teacher.id);

      const classIds = (classData ?? []).map(
        (item) => item.id
      );

      if (classIds.length === 0) {
        setStats({
          classes: 0,
          students: 0,
          cases: 0,
          assignments: 0,
          pending: 0,
          checked: 0,
        });

        setActivity([]);
        setPendingWorks([]);
        return;
      }

      // Ученики этих классов
      const { data: studentData } = await supabase
        .from("students")
        .select("id")
        .in("class_id", classIds);

      const studentIds = (studentData ?? []).map(
        (item) => item.id
      );

      // Назначенные кейсы
      const { data: assignmentData } = await supabase
        .from("case_assignments")
        .select("id, case_id")
        .in("class_id", classIds);

      const assignments = assignmentData ?? [];

      // Все созданные кейсы
      const { count: caseCount } = await supabase
        .from("cases")
        .select("id", {
          count: "exact",
          head: true,
        });

      // Ответы учеников
      let answers: any[] = [];

      if (studentIds.length > 0) {
        const { data } = await supabase
          .from("student_answers")
          .select(`
            id,
            student_id,
            level,
            answer,
            score,
            teacher_comment,
            submitted_at,
            students (
              full_name
            ),
            tasks (
              case_id,
              cases (
                title
              )
            )
          `)
          .in("student_id", studentIds)
          .order("submitted_at", {
            ascending: false,
          });

        answers = data ?? [];
      }

      const pending = answers.filter(
        (item) =>
          item.teacher_comment === null &&
          item.score === null
      );

      const checked = answers.filter(
        (item) =>
          item.teacher_comment !== null ||
          item.score !== null
      );

      setStats({
        classes: classIds.length,
        students: studentIds.length,
        cases: caseCount ?? 0,
        assignments: assignments.length,
        pending: pending.length,
        checked: checked.length,
      });

      setPendingWorks(
        pending.slice(0, 5).map((item) => ({
          id: item.id,
          student:
            item.students?.full_name || "Ученик",
          caseTitle:
            item.tasks?.cases?.title || "Кейс",
          level:
            levelLabels[item.level] || item.level || "—",
        }))
      );

      setActivity(
        answers.slice(0, 6).map((item) => ({
          id: item.id,
          student:
            item.students?.full_name || "Ученик",
          caseTitle:
            item.tasks?.cases?.title || "Кейс",
          level:
            levelLabels[item.level] || item.level || "—",
          submittedAt: item.submitted_at,
        }))
      );
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  function formatDate(date: string | null) {
    if (!date) return "—";

    return new Date(date).toLocaleDateString(
      "ru-RU",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-[#070D19] text-slate-100 p-8">
      <div className="max-w-7xl mx-auto">

        {/* Заголовок */}

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">
            Кабинет учителя
          </h1>

          <p className="mt-2 text-slate-400">
            Обзор учебной активности
          </p>
        </div>

        {/* Статистика */}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">

          <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
            <p className="text-sm text-slate-500">
              Классы
            </p>

            <p className="text-4xl font-bold text-white mt-2">
              {loading ? "—" : stats.classes}
            </p>

            <p className="text-sm text-slate-500 mt-3">
              Мои классы
            </p>
          </div>

          <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
            <p className="text-sm text-slate-500">
              Ученики
            </p>

            <p className="text-4xl font-bold text-white mt-2">
              {loading ? "—" : stats.students}
            </p>

            <p className="text-sm text-slate-500 mt-3">
              Всего учеников
            </p>
          </div>

          <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
            <p className="text-sm text-slate-500">
              Кейсы
            </p>

            <p className="text-4xl font-bold text-white mt-2">
              {loading ? "—" : stats.cases}
            </p>

            <p className="text-sm text-slate-500 mt-3">
              Создано кейсов
            </p>
          </div>

          <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">
            <p className="text-sm text-slate-500">
              Назначено
            </p>

            <p className="text-4xl font-bold text-white mt-2">
              {loading ? "—" : stats.assignments}
            </p>

            <p className="text-sm text-slate-500 mt-3">
              Назначенных кейсов
            </p>
          </div>

        </div>

        {/* Что нужно сделать */}

        <div className="mt-6 bg-[#0F172A] border border-blue-500/30 rounded-2xl p-6">

          <div className="flex items-center justify-between gap-4">

            <div>
              <p className="text-sm text-slate-500">
                Требуют проверки
              </p>

              <h2 className="text-2xl font-bold text-white mt-1">
                На проверку — {stats.pending}{" "}
                {stats.pending === 1
                  ? "работа"
                  : "работ"}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                window.location.href = "/works";
              }}
              className="shrink-0 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-3 font-semibold text-white transition-colors"
            >
              Перейти к работам
            </button>

          </div>

        </div>

        {/* Последняя активность + статистика работ */}

        <div className="mt-6 grid gap-6 lg:grid-cols-3">

          <div className="lg:col-span-2 bg-[#0F172A] border border-slate-800/80 rounded-2xl overflow-hidden">

            <div className="px-6 py-5 border-b border-slate-800/80">
              <h2 className="text-lg font-semibold text-white">
                Последняя активность
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Последние отправленные работы
              </p>
            </div>

            {activity.length === 0 ? (
              <div className="px-6 py-10 text-center text-slate-500">
                Пока нет активности.
              </div>
            ) : (
              <div>
                {activity.map((item) => (
                  <div
                    key={item.id}
                    className="px-6 py-4 border-b border-slate-800/50 last:border-b-0"
                  >
                    <div className="flex items-center justify-between gap-4">

                      <div>
                        <p className="text-sm font-medium text-white">
                          {item.student}
                        </p>

                        <p className="text-sm text-slate-400 mt-1">
                          {item.caseTitle}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs text-blue-400">
                          {item.level}
                        </p>

                        <p className="text-xs text-slate-600 mt-1">
                          {formatDate(item.submittedAt)}
                        </p>
                      </div>

                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>

          <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl p-6">

            <h2 className="text-lg font-semibold text-white">
              Работы
            </h2>

            <div className="mt-6 space-y-5">

              <div>
                <p className="text-sm text-slate-500">
                  Ожидают проверки
                </p>

                <p className="text-3xl font-bold text-blue-400 mt-1">
                  {stats.pending}
                </p>
              </div>

              <div className="border-t border-slate-800 pt-5">
                <p className="text-sm text-slate-500">
                  Проверено
                </p>

                <p className="text-3xl font-bold text-white mt-1">
                  {stats.checked}
                </p>
              </div>

            </div>

          </div>

        </div>

        {/* На проверку */}

        <div className="mt-6 bg-[#0F172A] border border-slate-800/80 rounded-2xl overflow-hidden">

          <div className="px-6 py-5 border-b border-slate-800/80 flex items-center justify-between">

            <div>
              <h2 className="text-lg font-semibold text-white">
                Требуют проверки
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Работы, ожидающие оценки учителя
              </p>
            </div>

            {pendingWorks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/works";
                }}
                className="text-sm text-blue-400 hover:text-blue-300"
              >
                Все работы →
              </button>
            )}

          </div>

          {pendingWorks.length === 0 ? (
            <div className="px-6 py-8 text-center text-slate-500">
              Нет работ, ожидающих проверки.
            </div>
          ) : (
            <div>
              {pendingWorks.map((work) => (
                <div
                  key={work.id}
                  className="px-6 py-4 border-b border-slate-800/50 last:border-b-0 flex items-center justify-between gap-4"
                >

                  <div>
                    <p className="text-sm font-medium text-white">
                      {work.student}
                    </p>

                    <p className="text-sm text-slate-400 mt-1">
                      {work.caseTitle}
                    </p>
                  </div>

                  <span className="text-sm text-blue-400 shrink-0">
                    {work.level}
                  </span>

                </div>
              ))}
            </div>
          )}

        </div>

      </div>
    </div>
  );
}