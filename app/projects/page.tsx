"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Project {
  id: number;
  title: string;
  category: string;
  problem_situation: string;
}

interface Comment {
  id: number;
  project_id: number;
  author_id: string;
  tag: string;
  content: string;
  likes: number;
  author: string;
  role: "Ученик" | "Учитель" | "Пользователь";
}

const TAGS = [
  "💡 Гипотеза",
  "🔍 Наблюдение",
  "🐛 Найдена ошибка",
  "✅ Решение",
] as const;

type Tag = (typeof TAGS)[number];

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null);

  const [newCommentText, setNewCommentText] = useState("");
  const [selectedTag, setSelectedTag] = useState<Tag>("🔍 Наблюдение");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectCategory, setNewProjectCategory] =
    useState("Алгоритмизация и Python");
  const [newProjectProblem, setNewProjectProblem] = useState("");

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    setLoading(true);

    const { data, error } = await supabase
      .from("projects")
      .select("id,title,category,problem_situation")
      .order("id", { ascending: false });

    if (error) {
      alert(error.message);
      setLoading(false);
      return;
    }

    setProjects(data ?? []);

    if (data && data.length > 0) {
      setActiveProjectId((current) => current ?? data[0].id);
      await loadComments(data[0].id);
    }

    setLoading(false);
  }

  async function loadComments(projectId: number) {
    const { data, error } = await supabase
      .from("project_comments")
      .select("id,project_id,author_id,tag,content,likes")
      .eq("project_id", projectId)
      .order("id", { ascending: false });

    if (error) {
      alert(error.message);
      return;
    }

    const rawComments = data ?? [];

    if (rawComments.length === 0) {
      setComments([]);
      return;
    }

    const authorIds = [
      ...new Set(rawComments.map((comment) => comment.author_id)),
    ];

    const { data: teachers } = await supabase
      .from("teachers")
      .select("auth_id,full_name")
      .in("auth_id", authorIds);

    const { data: students } = await supabase
      .from("students")
      .select("auth_id,full_name")
      .in("auth_id", authorIds);

    const teacherMap = new Map(
      (teachers ?? []).map((teacher) => [
        teacher.auth_id,
        teacher.full_name,
      ])
    );

    const studentMap = new Map(
      (students ?? []).map((student) => [
        student.auth_id,
        student.full_name,
      ])
    );

    const preparedComments: Comment[] = rawComments.map((comment) => {
      const teacherName = teacherMap.get(comment.author_id);
      const studentName = studentMap.get(comment.author_id);

      return {
        ...comment,
        author:
          teacherName ||
          studentName ||
          "Зарегистрированный пользователь",
        role: teacherName
          ? "Учитель"
          : studentName
          ? "Ученик"
          : "Пользователь",
      };
    });

    setComments(preparedComments);
  }

  async function openProject(projectId: number) {
    setActiveProjectId(projectId);
    await loadComments(projectId);
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();

    if (!newProjectTitle.trim() || !newProjectProblem.trim()) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    console.log("USER:", user);

    if (!user) {
      alert("Необходимо войти в систему.");
      return;
    }

    const { data, error } = await supabase
      .from("projects")
      .insert({
        title: newProjectTitle.trim(),
        category: newProjectCategory,
        problem_situation: newProjectProblem.trim(),
      })
      .select()
      .single();

    if (error) {
      alert(error.message);
      return;
    }

    setProjects((prev) => [data, ...prev]);
    setActiveProjectId(data.id);

    setNewProjectTitle("");
    setNewProjectProblem("");
    setIsModalOpen(false);
    setComments([]);
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();

    if (!newCommentText.trim() || !activeProjectId) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      alert("Необходимо войти в систему.");
      return;
    }

    const { error } = await supabase
      .from("project_comments")
      .insert({
        project_id: activeProjectId,
        author_id: user.id,
        tag: selectedTag,
        content: newCommentText.trim(),
        likes: 0,
      });

    if (error) {
      alert(error.message);
      return;
    }

    setNewCommentText("");
    await loadComments(activeProjectId);
  }

  async function handleLike(comment: Comment) {
    const newLikes = (comment.likes ?? 0) + 1;

    const { error } = await supabase
      .from("project_comments")
      .update({ likes: newLikes })
      .eq("id", comment.id);

    if (error) {
      alert(error.message);
      return;
    }

    setComments((prev) =>
      prev.map((item) =>
        item.id === comment.id
          ? { ...item, likes: newLikes }
          : item
      )
    );
  }

  const activeProject = projects.find(
    (project) => project.id === activeProjectId
  );

  const activeComments = comments.filter(
    (comment) => comment.project_id === activeProjectId
  );

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#00091a] text-slate-400">
        Загрузка проектов...
      </div>
    );
  }

  return (
    <div className="h-full flex bg-[#00091a] text-white overflow-hidden">

      {/* ========================================================= */}
      {/* САЙДБАР */}
      {/* ========================================================= */}

      <aside className="w-80 lg:w-96 border-r border-slate-800/80 bg-[#030e25] flex flex-col shrink-0">

        <div className="p-6 border-b border-slate-800/80 flex flex-col gap-3">

          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold tracking-tight">
              Проекты и кейсы
            </h2>

            <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
              {projects.length}
            </span>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2"
          >
            <span>+</span>
            Создать проект
          </button>

        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">

          {projects.length === 0 ? (
            <div className="text-center text-slate-500 text-sm p-6">
              Проектов пока нет.
            </div>
          ) : (
            projects.map((project) => {

              const isActive = project.id === activeProjectId;

              const projectCommentsCount = comments.filter(
                (comment) => comment.project_id === project.id
              ).length;

              return (
                <button
                  key={project.id}
                  onClick={() => openProject(project.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    isActive
                      ? "bg-blue-600/15 border-blue-500/50 text-white shadow-lg shadow-blue-950/40"
                      : "bg-[#09152e]/50 border-slate-800/60 text-slate-300 hover:bg-[#09152e] hover:border-slate-700"
                  }`}
                >

                  <div className="flex items-center justify-between text-xs mb-2">

                    <span className="text-blue-400 font-semibold">
                      {project.category}
                    </span>

                  </div>

                  <h3 className="font-bold text-sm leading-snug line-clamp-2">
                    {project.title}
                  </h3>

                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">

                    <span className="flex items-center gap-1">
                      💬 {projectCommentsCount} записей
                    </span>

                    {isActive && (
                      <span className="text-blue-400 font-bold">
                        Активен →
                      </span>
                    )}

                  </div>

                </button>
              );
            })
          )}

        </div>

      </aside>

      {/* ========================================================= */}
      {/* ОСНОВНОЕ ПОЛЕ */}
      {/* ========================================================= */}

      <main className="flex-1 flex flex-col h-full overflow-y-auto bg-[#00091a]">

        {activeProject ? (
          <>

            {/* Шапка проекта */}

            <div className="p-8 border-b border-slate-800/80 bg-[#030e25]/50">

              <div className="max-w-4xl">

                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  {activeProject.category}
                </span>

                <h1 className="text-2xl lg:text-3xl font-extrabold mt-1">
                  {activeProject.title}
                </h1>

                <div className="mt-4 p-4 rounded-xl bg-blue-950/20 border border-blue-500/20 text-slate-200 text-sm leading-relaxed">

                  <span className="font-bold text-blue-400 block mb-1">
                    🎯 Проблемная ситуация для исследования:
                  </span>

                  {activeProject.problem_situation}

                </div>

              </div>

            </div>

            {/* Форум */}

            <div className="flex-1 p-8 max-w-4xl w-full">

              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">

                <span>Форум наблюдений</span>

                <span className="text-xs text-slate-400 font-normal">
                  ({activeComments.length} сообщений)
                </span>

              </h2>

              {/* Форма комментария */}

              <form
                onSubmit={handleAddComment}
                className="mb-8 p-4 rounded-2xl bg-[#030e25] border border-slate-800 shadow-xl"
              >

                <div className="flex items-center gap-2 mb-3 flex-wrap">

                  <span className="text-xs text-slate-400 font-medium">
                    Метка записи:
                  </span>

                  {TAGS.map((tag) => (

                    <button
                      type="button"
                      key={tag}
                      onClick={() => setSelectedTag(tag)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        selectedTag === tag
                          ? "bg-blue-600 text-white"
                          : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      {tag}
                    </button>

                  ))}

                </div>

                <textarea
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  placeholder="Поделитесь своими наблюдениями по этому проекту..."
                  rows={3}
                  className="w-full bg-[#00091a] border border-slate-700/80 rounded-xl p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                />

                <div className="mt-3 flex justify-end">

                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-lg shadow-blue-600/30 transition-all"
                  >
                    Опубликовать запись
                  </button>

                </div>

              </form>

              {/* Комментарии */}

              <div className="space-y-4">

                {activeComments.length > 0 ? (

                  activeComments.map((comment) => (

                    <div
                      key={comment.id}
                      className="p-5 rounded-2xl bg-[#030e25] border border-slate-800/80 hover:border-slate-700/80 transition-all"
                    >

                      <div className="flex items-center justify-between mb-3">

                        <div className="flex items-center gap-3">

                          <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xl">
                            {comment.role === "Учитель"
                              ? "👩‍🏫"
                              : comment.role === "Ученик"
                              ? "🎓"
                              : "👤"}
                          </div>

                          <div>

                            <div className="flex items-center gap-2">

                              <span className="font-bold text-sm text-white">
                                {comment.author}
                              </span>

                              {comment.role !== "Пользователь" && (
                                <span className="px-2 py-0.5 rounded text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold">
                                  {comment.role}
                                </span>
                              )}

                            </div>

                          </div>

                        </div>

                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700">
                          {comment.tag}
                        </span>

                      </div>

                      <p className="text-sm text-slate-300 leading-relaxed">
                        {comment.content}
                      </p>

                      <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">

                        <button
                          onClick={() => handleLike(comment)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-slate-800/50 text-slate-400 border-slate-700/60 hover:text-white"
                        >
                          👍 Полезно ({comment.likes})
                        </button>

                      </div>

                    </div>

                  ))

                ) : (

                  <div className="p-8 text-center border border-dashed border-slate-800 rounded-2xl text-slate-500 text-sm">
                    В этом проекте пока нет наблюдений. Станьте первым,
                    кто предложит гипотезу!
                  </div>

                )}

              </div>

            </div>

          </>
        ) : (

          <div className="h-full flex items-center justify-center text-slate-500">
            Создайте первый проект.
          </div>

        )}

      </main>

      {/* ========================================================= */}
      {/* МОДАЛЬНОЕ ОКНО СОЗДАНИЯ ПРОЕКТА */}
      {/* ========================================================= */}

      {isModalOpen && (

        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">

          <div className="bg-[#030e25] border border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl">

            <h3 className="text-xl font-bold mb-4 text-white">
              Создать новый исследовательский проект
            </h3>

            <form
              onSubmit={handleCreateProject}
              className="space-y-4"
            >

              <div>

                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Название проекта
                </label>

                <input
                  type="text"
                  required
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  placeholder="Например: Исследование алгоритмов сортировки"
                  className="w-full bg-[#00091a] border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-blue-500"
                />

              </div>

              <div>

                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Категория / Раздел
                </label>

                <select
                  value={newProjectCategory}
                  onChange={(e) => setNewProjectCategory(e.target.value)}
                  className="w-full bg-[#00091a] border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option>Алгоритмизация и Python</option>
                  <option>Структуры данных</option>
                  <option>Информационная безопасность</option>
                  <option>Базы данных и SQL</option>
                </select>

              </div>

              <div>

                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Проблемная ситуация
                </label>

                <textarea
                  required
                  rows={4}
                  value={newProjectProblem}
                  onChange={(e) => setNewProjectProblem(e.target.value)}
                  placeholder="Опишите проблему, с которой столкнутся ученики..."
                  className="w-full bg-[#00091a] border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
                />

              </div>

              <div className="flex items-center justify-end gap-3 pt-2">

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-sm font-semibold"
                >
                  Отмена
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-lg shadow-blue-600/30"
                >
                  Создать проект
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}