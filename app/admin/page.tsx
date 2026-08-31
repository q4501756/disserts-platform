"use client";

import { useEffect, useState } from "react";
import { requireRole } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

interface Teacher {
  id: number;
  school_id: number | null;
  full_name: string;
  status: string;
}

export default function AdminPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  // --------------------------------------------------
  // Проверка доступа
  // --------------------------------------------------

  useEffect(() => {
    async function checkAccess() {
      const role = await requireRole(["admin"]);

      if (role === "admin") {
        setAuthorized(true);
      }
    }

    checkAccess();
  }, []);

  // --------------------------------------------------
  // Загружаем учителей только после авторизации
  // --------------------------------------------------

  useEffect(() => {
    if (!authorized) return;

    loadTeachers();
  }, [authorized]);

  async function loadTeachers() {
    setLoading(true);

    const { data, error } = await supabase
      .from("teachers")
      .select("id, school_id, full_name, status")
      .order("full_name");

    if (error) {
      alert(error.message);
      setLoading(false);
      return;
    }

    setTeachers(data ?? []);
    setLoading(false);
  }

  // --------------------------------------------------
  // Изменение статуса
  // --------------------------------------------------

  async function updateStatus(
    id: number,
    status: string
  ) {
    const { error } = await supabase
      .from("teachers")
      .update({ status })
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    setTeachers((prev) =>
      prev.map((teacher) =>
        teacher.id === id
          ? { ...teacher, status }
          : teacher
      )
    );
  }

  function statusClass(status: string) {
    if (status === "Зарегистрирован") {
      return "text-emerald-400";
    }

    if (status === "Отклонён") {
      return "text-red-400";
    }

    return "text-amber-400";
  }

  // --------------------------------------------------
  // Пока проверяем доступ — ничего не показываем
  // --------------------------------------------------

  if (!authorized) {
    return null;
  }

  // --------------------------------------------------
  // Админка
  // --------------------------------------------------

  return (
    <div className="min-h-full bg-[#070D19] text-slate-100 p-8">
      <div className="max-w-5xl mx-auto">

        <h1 className="text-3xl font-bold text-white">
          Администрирование
        </h1>

        <p className="text-slate-400 mt-1">
          Учётные записи учителей
        </p>

        <div className="mt-8 bg-[#0F172A] border border-slate-800/80 rounded-2xl overflow-hidden">

          {loading ? (
            <div className="p-8 text-slate-500">
              Загрузка...
            </div>
          ) : teachers.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              Нет учётных записей учителей.
            </div>
          ) : (
            <div>

              {teachers.map((teacher) => (
                <div
                  key={teacher.id}
                  className="px-6 py-5 border-b border-slate-800/60 last:border-b-0"
                >

                  <div className="flex items-center justify-between gap-6">

                    <div className="min-w-0">

                      <p className="font-semibold text-white">
                        {teacher.full_name}
                      </p>

                      <p className="text-sm text-slate-500 mt-1">
                        Кабинет учителя
                      </p>

                    </div>

                    <div className="flex items-center gap-5 shrink-0">

                      <span
                        className={`text-sm font-medium ${statusClass(
                          teacher.status
                        )}`}
                      >
                        {teacher.status}
                      </span>

                      {teacher.status ===
                        "Запрос на регистрацию" && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              updateStatus(
                                teacher.id,
                                "Зарегистрирован"
                              )
                            }
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
                          >
                            Одобрить
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateStatus(
                                teacher.id,
                                "Отклонён"
                              )
                            }
                            className="px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-red-900/40 text-slate-300 hover:text-red-400 text-sm font-medium transition-colors"
                          >
                            Отклонить
                          </button>
                        </>
                      )}

                      {teacher.status === "Отклонён" && (
                        <button
                          type="button"
                          onClick={() =>
                            updateStatus(
                              teacher.id,
                              "Запрос на регистрацию"
                            )
                          }
                          className="px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-slate-300 text-sm font-medium transition-colors"
                        >
                          Вернуть запрос
                        </button>
                      )}

                    </div>
                  </div>
                </div>
              ))}

            </div>
          )}

        </div>
      </div>
    </div>
  );
}