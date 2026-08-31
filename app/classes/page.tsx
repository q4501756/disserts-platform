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

interface CaseItem {
  id: number;
  title: string;
  deadline: string | null;
}

interface Assignment {
  id: number;
  case_id: number;
  deadline: string | null;
  cases: CaseItem | null;
}

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClass, setSelectedClass] =
    useState<ClassItem | null>(null);

  const [cases, setCases] = useState<CaseItem[]>([]);
  const [assignedCases, setAssignedCases] =
    useState<Assignment[]>([]);

  const [newClassName, setNewClassName] = useState("");
  const [showCreateClass, setShowCreateClass] =
    useState(false);

  const [showImportStudents, setShowImportStudents] =
    useState(false);
  const [importing, setImporting] = useState(false);

  const [importResult, setImportResult] = useState<
    {
      full_name: string;
      student_code: string;
      password: string;
    }[]
  >([]);

  const [openStudents, setOpenStudents] =
    useState(false);

  const [showAssignCase, setShowAssignCase] =
    useState(false);

  const [selectedCaseId, setSelectedCaseId] =
    useState<number | "">("");

  const [assignmentDeadline, setAssignmentDeadline] =
    useState("");

  const [loadingClasses, setLoadingClasses] =
    useState(true);

  const [loadingStudents, setLoadingStudents] =
    useState(false);

  useEffect(() => {
    loadClasses();
    loadCases();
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

  async function loadCases() {
    const { data, error } = await supabase
      .from("cases")
      .select("id, title, deadline")
      .order("id");

    if (error) {
      alert(error.message);
      return;
    }

    setCases(data ?? []);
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

  async function loadAssignedCases(classId: number) {
    const { data, error } = await supabase
      .from("case_assignments")
      .select(`
        id,
        case_id,
        deadline,
        cases (
          id,
          title,
          deadline
        )
      `)
      .eq("class_id", classId)
      .order("id");

    if (error) {
      alert(error.message);
      return;
    }

    setAssignedCases(
      (data ?? []) as unknown as Assignment[]
    );
  }

  async function openClass(item: ClassItem) {
    setSelectedClass(item);
    setStudents([]);
    setAssignedCases([]);
    setOpenStudents(false);

    await loadStudents(item.id);
    await loadAssignedCases(item.id);
  }

  async function createClass() {
    const name = newClassName.trim();

    if (!name) {
      alert("Введите название класса");
      return;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      alert("Не удалось определить текущего пользователя");
      return;
    }

    const { data: teacher, error: teacherError } =
      await supabase
        .from("teachers")
        .select("id")
        .eq("auth_id", user.id)
        .single();

    if (teacherError || !teacher) {
      alert("Профиль учителя не найден");
      return;
    }

    const { data, error } = await supabase
      .from("classes")
      .insert({
        name,
        teacher_id: teacher.id,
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
    setAssignedCases([]);

    setNewClassName("");
    setShowCreateClass(false);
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

  function openAssignCase() {
    setSelectedCaseId("");
    setAssignmentDeadline("");
    setShowAssignCase(true);
  }

  function selectCase(caseId: number | "") {
    setSelectedCaseId(caseId);

    if (!caseId) {
      setAssignmentDeadline("");
      return;
    }

    const selectedCase = cases.find(
      (item) => item.id === caseId
    );

    setAssignmentDeadline(
      selectedCase?.deadline ?? ""
    );
  }

  async function assignCase() {
    if (!selectedClass || !selectedCaseId) {
      alert("Выберите кейс");
      return;
    }

    const alreadyAssigned = assignedCases.some(
      (item) => item.case_id === Number(selectedCaseId)
    );

    if (alreadyAssigned) {
      alert("Этот кейс уже назначен этому классу");
      return;
    }

    const selectedCase = cases.find(
      (item) => item.id === Number(selectedCaseId)
    );

    const deadline =
      assignmentDeadline ||
      selectedCase?.deadline ||
      null;

    const { error } = await supabase
      .from("case_assignments")
      .insert({
        case_id: Number(selectedCaseId),
        class_id: selectedClass.id,
        deadline,
      });

    if (error) {
      alert(error.message);
      return;
    }

    await loadAssignedCases(selectedClass.id);

    setShowAssignCase(false);
    setSelectedCaseId("");
    setAssignmentDeadline("");
  }

  async function removeAssignment(
    assignmentId: number
  ) {
    const { error } = await supabase
      .from("case_assignments")
      .delete()
      .eq("id", assignmentId);

    if (error) {
      alert(error.message);
      return;
    }

    if (selectedClass) {
      await loadAssignedCases(selectedClass.id);
    }
  }

  function downloadCredentials() {
    if (importResult.length === 0) return;

    const header = "ФИО;Логин;Пароль\n";

    const rows = importResult
      .map(
        (student) =>
          `"${student.full_name}";"${student.student_code}";"${student.password}"`
      )
      .join("\n");

    const csv = "\uFEFF" + header + rows;

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `данные-для-входа-${
      selectedClass?.name || "класс"
    }.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  async function importStudents(file: File) {
    if (!selectedClass) return;

    setImporting(true);
    setImportResult([]);

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      let text: string;

      if (
        bytes.length >= 3 &&
        bytes[0] === 0xef &&
        bytes[1] === 0xbb &&
        bytes[2] === 0xbf
      ) {
        text = new TextDecoder("utf-8").decode(buffer);
      } else {
        const utf8Text =
          new TextDecoder("utf-8").decode(buffer);

        text = utf8Text.includes("�")
          ? new TextDecoder("windows-1251").decode(buffer)
          : utf8Text;
      }

      const names = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .filter(
          (line) =>
            line.toLowerCase() !== "full_name"
        );

      if (names.length === 0) {
        alert("В CSV нет учеников");
        return;
      }

      const response = await fetch(
        "/teacher/student-import",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            classId: selectedClass.id,
            names,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Ошибка импорта");
        return;
      }

      if (!Array.isArray(result.students)) {
        alert("Сервер вернул некорректный результат");
        return;
      }

      setImportResult(result.students);

      await loadStudents(selectedClass.id);
    } catch (error) {
      console.error(error);
      alert("Не удалось импортировать CSV");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="h-full flex bg-[#070D19] text-slate-100">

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

      <main className="flex-1 overflow-y-auto p-8 bg-[#070D19]">

        {!selectedClass ? (
          <div className="h-full flex items-center justify-center text-slate-500">
            Выберите класс или создайте новый.
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-4">

            <div className="flex items-center justify-between mb-2">
              <div>
                <h1 className="text-3xl font-bold text-white">
                  {selectedClass.name}
                </h1>

                <p className="text-sm text-slate-500 mt-1">
                  Управление учениками и назначенными кейсами
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setShowImportStudents(true)
                }
                className="rounded-xl bg-[#1E293B] hover:bg-slate-700 px-5 py-3 font-semibold text-slate-200 transition-colors"
              >
                Импорт CSV
              </button>
            </div>

            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl overflow-hidden">

              <button
                type="button"
                onClick={() =>
                  setOpenStudents(!openStudents)
                }
                className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-800/50 transition-colors"
              >
                <div className="text-left">
                  <h2 className="text-lg font-semibold text-white">
                    Ученики
                  </h2>

                  <p className="text-xs text-slate-500 mt-1">
                    {students.length} ученик(ов)
                  </p>
                </div>

                <span className="text-slate-500 text-lg">
                  {openStudents ? "−" : "+"}
                </span>
              </button>

              {openStudents && (
                <div className="border-t border-slate-800/80">

                  {loadingStudents ? (
                    <div className="px-6 py-4 text-sm text-slate-500">
                      Загрузка...
                    </div>
                  ) : students.length === 0 ? (
                    <div className="px-6 py-5 text-sm text-slate-500">
                      В этом классе пока нет учеников.
                    </div>
                  ) : (
                    students.map((student, index) => (
                      <div
                        key={student.id}
                        className="flex items-center justify-between px-6 py-2.5 border-b border-slate-800/40 last:border-b-0"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-600 w-5">
                            {index + 1}
                          </span>

                          <span className="text-sm text-slate-300">
                            {student.full_name}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            deleteStudent(student.id)
                          }
                          className="text-xs text-slate-600 hover:text-red-400 transition-colors"
                        >
                          Удалить
                        </button>
                      </div>
                    ))
                  )}

                </div>
              )}

            </div>

            <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl overflow-hidden">

              <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800/80">

                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Назначенные кейсы
                  </h2>

                  <p className="text-xs text-slate-500 mt-1">
                    Кейсы, доступные ученикам этого класса
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openAssignCase}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white transition-colors"
                >
                  + Назначить кейс
                </button>

              </div>

              {assignedCases.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-slate-500">
                  Пока нет назначенных кейсов.
                </div>
              ) : (
                <div>
                  {assignedCases.map((assignment) => (
                    <div
                      key={assignment.id}
                      className="flex items-center justify-between px-6 py-4 border-b border-slate-800/40 last:border-b-0"
                    >

                      <div>
                        <div className="text-sm font-medium text-slate-200">
                          {assignment.cases?.title ??
                            "Кейс"}
                        </div>

                        <div className="text-xs text-slate-500 mt-1">
                          Дедлайн:{" "}
                          {assignment.deadline
                            ? new Date(
                                assignment.deadline
                              ).toLocaleDateString(
                                "ru-RU"
                              )
                            : "не установлен"}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          removeAssignment(
                            assignment.id
                          )
                        }
                        className="text-xs text-slate-600 hover:text-red-400 transition-colors"
                      >
                        Снять
                      </button>

                    </div>
                  ))}
                </div>
              )}

            </div>

          </div>
        )}

      </main>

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

      {showAssignCase && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">

          <div className="w-full max-w-md bg-[#0F172A] border border-slate-700 rounded-2xl p-6 shadow-2xl">

            <h2 className="text-xl font-semibold text-white">
              Назначить кейс
            </h2>

            <p className="text-sm text-slate-400 mt-2">
              Класс: {selectedClass?.name}
            </p>

            <label className="block text-sm text-slate-300 mt-5 mb-2">
              Кейс
            </label>

            <select
              value={selectedCaseId}
              onChange={(e) =>
                selectCase(
                  e.target.value
                    ? Number(e.target.value)
                    : ""
                )
              }
              className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="">
                Выберите кейс
              </option>

              {cases
                .filter(
                  (item) =>
                    !assignedCases.some(
                      (assignment) =>
                        assignment.case_id === item.id
                    )
                )
                .map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.title}
                  </option>
                ))}
            </select>

            <label className="block text-sm text-slate-300 mt-5 mb-2">
              Дедлайн
            </label>

            <input
              type="date"
              value={assignmentDeadline}
              onChange={(e) =>
                setAssignmentDeadline(
                  e.target.value
                )
              }
              className="w-full rounded-xl bg-[#1A2438] border border-slate-700/50 p-3 text-white focus:border-blue-500 focus:outline-none"
            />

            <div className="flex justify-end gap-3 mt-6">

              <button
                type="button"
                onClick={() => {
                  setShowAssignCase(false);
                  setSelectedCaseId("");
                  setAssignmentDeadline("");
                }}
                className="px-5 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Отмена
              </button>

              <button
                type="button"
                onClick={assignCase}
                disabled={!selectedCaseId}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold transition-colors"
              >
                Назначить
              </button>

            </div>

          </div>
        </div>
      )}

      {showImportStudents && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">

          <div className="w-full max-w-lg bg-[#0F172A] border border-slate-700 rounded-2xl p-6 shadow-2xl">

            {!importResult.length ? (
              <>
                <h2 className="text-xl font-semibold text-white">
                  Загрузить учеников
                </h2>

                <p className="text-sm text-slate-400 mt-2">
                  Загрузите CSV-файл. В каждой строке должно быть одно ФИО.
                </p>

                <div className="mt-5">
                  <label className="flex items-center justify-center w-full h-32 rounded-xl border border-dashed border-slate-600 hover:border-blue-500 cursor-pointer transition-colors">

                    <div className="text-center">

                      <div className="text-slate-300 font-medium">
                        {importing ? (
                          <>
                            Создаём учётные записи...
                            <br />
                            Пожалуйста, не закрывайте окно
                          </>
                        ) : (
                          "Нажмите, чтобы выбрать CSV"
                        )}
                      </div>

                      <div className="text-xs text-slate-500 mt-2">
                        Например: Иванов Иван
                      </div>

                    </div>

                    <input
                      type="file"
                      accept=".csv,text/csv"
                      className="hidden"
                      disabled={importing}
                      onChange={(e) => {
                        const file =
                          e.target.files?.[0];

                        if (file) {
                          importStudents(file);
                        }

                        e.currentTarget.value = "";
                      }}
                    />

                  </label>
                </div>

                <div className="flex justify-end mt-6">

                  <button
                    type="button"
                    onClick={() =>
                      setShowImportStudents(false)
                    }
                    disabled={importing}
                    className="px-5 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-slate-300 transition-colors"
                  >
                    Отмена
                  </button>

                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold text-white">
                  Ученики созданы
                </h2>

                <p className="text-sm text-slate-400 mt-2">
                  Передайте ученикам их логин и пароль. Эти пароли больше нигде не будут показаны.
                </p>

                <div className="mt-5 max-h-72 overflow-y-auto space-y-2">

                  {importResult.map((student) => (
                    <div
                      key={student.student_code}
                      className="rounded-xl bg-[#070D19] border border-slate-800 p-3"
                    >

                      <div className="font-medium text-white">
                        {student.full_name}
                      </div>

                      <div className="text-sm mt-1">
                        <span className="text-slate-500">
                          Логин:
                        </span>{" "}
                        <span className="text-blue-400">
                          {student.student_code}
                        </span>
                      </div>

                      <div className="text-sm">
                        <span className="text-slate-500">
                          Пароль:
                        </span>{" "}
                        <span className="text-slate-200">
                          {student.password}
                        </span>
                      </div>

                    </div>
                  ))}

                </div>

                <div className="flex items-center justify-between gap-3 mt-6">

                  <button
                    type="button"
                    onClick={downloadCredentials}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
                  >
                    Скачать данные
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowImportStudents(false);
                      setImportResult([]);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-slate-300 transition-colors"
                  >
                    Закрыть
                  </button>

                </div>
              </>
            )}

          </div>
        </div>
      )}

    </div>
  );
}