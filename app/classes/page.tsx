"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface ClassItem {
  id: number;
  teacher_id: number | null;
  name: string;
}

interface Student {
  id: number;
  class_id: number;
  full_name: string;
}

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassItem | null>(null);

  const [newClassName, setNewClassName] = useState("");
  const [newStudentName, setNewStudentName] = useState("");

  const [showCreateClass, setShowCreateClass] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useEffect(() => {
    loadClasses();
  }, []);

  async function loadClasses() {
    setLoadingClasses(true);

    const { data, error } = await supabase
      .from("classes")
      .select("id, teacher_id, name")
      .order("id");

    if (error) {
      alert(error.message);
      setLoadingClasses(false);
      return;
    }

    setClasses(data ?? []);
    setLoadingClasses(false);
  }

  async function loadStudents(classId: number) {
    setLoadingStudents(true);

    const { data, error } = await supabase
      .from("students")
      .select("id, class_id, full_name")
      .eq("class_id", classId)
      .order("full_name");

    if (error) {
      alert(error.message);
      setLoadingStudents(false);
      return;
    }

    setStudents(data ?? []);
    setLoadingStudents(false);
  }

  async function openClass(item: ClassItem) {
    setSelectedClass(item);
    await loadStudents(item.id);
  }

  async function createClass() {
    const name = newClassName.trim();

    if (!name) {
      alert("Введите название класса");
      return;
    }

    const { data, error } = await supabase
      .from("classes")
      .insert({
        name,
        teacher_id: null,
      })
      .select("id, teacher_id, name")
      .single();

    if (error) {
      alert(error.message);
      return;
    }

    setClasses((prev) => [...prev, data]);
    setSelectedClass(data);
    setStudents([]);

    setNewClassName("");
    setShowCreateClass(false);
  }

  async function addStudent() {
    if (!selectedClass) return;

    const fullName = newStudentName.trim();

    if (!fullName) {
      alert("Введите ФИО ученика");
      return;
    }

    const { data, error } = await supabase
      .from("students")
      .insert({
        class_id: selectedClass.id,
        full_name: fullName,
      })
      .select("id, class_id, full_name")
      .single();

    if (error) {
      alert(error.message);
      return;
    }

    setStudents((prev) =>
      [...prev, data].sort((a, b) =>
        a.full_name.localeCompare(b.full_name)
      )
    );

    setNewStudentName("");
    setShowAddStudent(false);
  }

  async function deleteStudent(studentId: number) {
    const { error } = await supabase
      .from("students")
      .delete()
      .eq("id", studentId);

    if (error) {
      alert(error.message);
      return;
    }

    setStudents((prev) =>
      prev.filter((student) => student.id !== studentId)
    );
  }

  return (
    <div className="h-full flex bg-[#070D19] text-slate-100">
      {/* Левая панель */}
      <aside className="w-80 bg-[#0F172A] border-r border-slate-800/80 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-800/80">
          <h1 className="text-2xl font-bold text-white">
            Классы
          </h1>

          <p className="text-slate-400 text-sm mt-1">
            Управление классами
          </p>

          <button
            type="button"
            onClick={() => setShowCreateClass(true)}
            className="mt-6 w-full rounded-xl bg-blue-600 hover:bg-blue-700 py-3 font-semibold text-white transition-colors shadow-lg shadow-blue-600/20"
          >
            + Добавить класс
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingClasses ? (
            <div className="p-6 text-slate-500">
              Загрузка...
            </div>
          ) : classes.length === 0 ? (
            <div className="p-6 text-slate-500">
              Пока нет классов.
            </div>
          ) : (
            classes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openClass(item)}
                className={`w-full text-left px-6 py-4 border-b border-slate-800/50 transition-colors ${
                  selectedClass?.id === item.id
                    ? "bg-[#1E293B] text-blue-400 font-medium border-l-4 border-l-blue-500"
                    : "hover:bg-slate-800/50 text-slate-300"
                }`}
              >
                {item.name}
              </button>
            ))
          )}
        </div>
      </aside>

      {/* Правая часть */}
      <main className="flex-1 overflow-y-auto p-8 bg-[#070D19]">
        {!selectedClass ? (
          <div className="h-full flex items-center justify-center text-slate-500">
            Выберите класс или создайте новый.
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Заголовок */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-white">
                  {selectedClass.name}
                </h1>

                <p className="text-slate-400 mt-1">
                  Ученики класса
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddStudent(true)}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-3 font-semibold text-white transition-colors"
              >
                + Добавить ученика
              </button>
            </div>

            {/* Ученики */}
            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-800/80">
                <h2 className="text-xl font-semibold text-white">
                  Ученики
                </h2>
              </div>

              {loadingStudents ? (
                <div className="p-6 text-slate-500">
                  Загрузка...
                </div>
              ) : students.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  В этом классе пока нет учеников.
                </div>
              ) : (
                <div>
                  {students.map((student, index) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between px-6 py-4 border-b border-slate-800/50 last:border-b-0"
                    >
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-slate-500 w-6">
                          {index + 1}
                        </span>

                        <span className="text-slate-200">
                          {student.full_name}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          deleteStudent(student.id)
                        }
                        className="text-sm text-slate-500 hover:text-red-400 transition-colors"
                      >
                        Удалить
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Создание класса */}
      {showCreateClass && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="w-full max-w-md bg-[#0F172A] border border-slate-700 rounded-2xl p-6 shadow-2xl">
            <h2 className="text-xl font-semibold text-white">
              Добавить класс
            </h2>

            <input
              autoFocus
              value={newClassName}
              onChange={(e) =>
                setNewClassName(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  createClass();
                }
              }}
              placeholder="Например: 7А"
              className="mt-5 w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />

            <div className="flex justify-end gap-3 mt-5">
              <button
                type="button"
                onClick={() => {
                  setShowCreateClass(false);
                  setNewClassName("");
                }}
                className="px-5 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Отмена
              </button>

              <button
                type="button"
                onClick={createClass}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
              >
                Создать
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Добавление ученика */}
      {showAddStudent && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="w-full max-w-md bg-[#0F172A] border border-slate-700 rounded-2xl p-6 shadow-2xl">
            <h2 className="text-xl font-semibold text-white">
              Добавить ученика
            </h2>

            <p className="text-sm text-slate-400 mt-1">
              Класс: {selectedClass?.name}
            </p>

            <input
              autoFocus
              value={newStudentName}
              onChange={(e) =>
                setNewStudentName(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  addStudent();
                }
              }}
              placeholder="ФИО ученика"
              className="mt-5 w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />

            <div className="flex justify-end gap-3 mt-5">
              <button
                type="button"
                onClick={() => {
                  setShowAddStudent(false);
                  setNewStudentName("");
                }}
                className="px-5 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Отмена
              </button>

              <button
                type="button"
                onClick={addStudent}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
              >
                Добавить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}