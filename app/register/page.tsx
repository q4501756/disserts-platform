"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function registerTeacher() {
    setMessage("");

    if (
      !fullName.trim() ||
      !schoolName.trim() ||
      !email.trim() ||
      !password
    ) {
      setMessage("Заполните все поля.");
      return;
    }

    setLoading(true);

    try {
      // --------------------------------------------------
      // 1. Ищем школу
      // --------------------------------------------------

      const { data: existingSchool, error: searchError } =
        await supabase
          .from("schools")
          .select("school_id, name")
          .ilike("name", schoolName.trim())
          .maybeSingle();

      if (searchError) {
        setMessage(
          `Ошибка поиска школы: ${searchError.message}`
        );
        return;
      }

      let schoolId: number;

      // --------------------------------------------------
      // 2. Если школы нет — создаём
      // --------------------------------------------------

      if (!existingSchool) {
        const { data: newSchool, error: createSchoolError } =
          await supabase
            .from("schools")
            .insert({
              name: schoolName.trim(),
            })
            .select("school_id")
            .single();

        if (createSchoolError) {
          setMessage(
            `Ошибка создания школы: ${createSchoolError.message}`
          );
          return;
        }

        schoolId = newSchool.school_id;
      } else {
        schoolId = existingSchool.school_id;
      }

      // --------------------------------------------------
      // 3. Создаём пользователя Supabase Auth
      // --------------------------------------------------

      const { data: authData, error: authError } =
        await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              role: "teacher",
            },
          },
        });

      if (authError) {
        setMessage(
          `Ошибка регистрации: ${authError.message}`
        );
        return;
      }

      if (!authData.user) {
        setMessage(
          "Не удалось создать учётную запись."
        );
        return;
      }

      const authId = authData.user.id;

      // --------------------------------------------------
      // ВАЖНО:
      // profiles НЕ создаём вручную.
      //
      // Его автоматически создаёт trigger:
      //
      // auth.users
      //     ↓
      // handle_new_user()
      //     ↓
      // profiles
      // --------------------------------------------------

      // --------------------------------------------------
      // 4. Создаём запись учителя
      // --------------------------------------------------

      const { error: teacherError } =
        await supabase
          .from("teachers")
          .insert({
            auth_id: authId,
            school_id: schoolId,
            full_name: fullName.trim(),
            status: "Запрос на регистрацию",
          });

      if (teacherError) {
        console.error(
          "Ошибка создания teacher:",
          teacherError
        );

        setMessage(
          `Пользователь создан, но запись учителя не создана: ${teacherError.message}`
        );

        return;
      }

      // --------------------------------------------------
      // 5. Успешная регистрация
      // --------------------------------------------------

      setMessage(
        "Заявка отправлена. Дождитесь подтверждения администратора."
      );

      setFullName("");
      setSchoolName("");
      setEmail("");
      setPassword("");
    } catch (error) {
      console.error(error);

      setMessage(
        "Произошла ошибка. Попробуйте ещё раз."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#070D19] text-white flex items-center justify-center p-6">

      <div className="w-full max-w-md bg-[#0F172A] border border-slate-800 rounded-2xl p-8">

        <h1 className="text-3xl font-bold">
          Регистрация учителя
        </h1>

        <p className="text-slate-400 mt-2">
          Подайте заявку на регистрацию.
        </p>

        <div className="mt-6 space-y-4">

          {/* ФИО */}
          <input
            type="text"
            value={fullName}
            onChange={(e) =>
              setFullName(e.target.value)
            }
            placeholder="ФИО"
            className="w-full rounded-xl bg-[#1A2438] border border-slate-700 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />

          {/* Школа */}
          <div>

            <input
              type="text"
              value={schoolName}
              onChange={(e) =>
                setSchoolName(e.target.value)
              }
              placeholder="Название школы"
              className="w-full rounded-xl bg-[#1A2438] border border-slate-700 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />

            <p className="mt-2 text-xs text-slate-500">
              Если школы ещё нет в системе,
              она будет создана автоматически.
            </p>

          </div>

          {/* Email */}
          <input
            type="email"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
            placeholder="Email"
            className="w-full rounded-xl bg-[#1A2438] border border-slate-700 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />

          {/* Пароль */}
          <input
            type="password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
            placeholder="Пароль"
            className="w-full rounded-xl bg-[#1A2438] border border-slate-700 p-3 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />

          {/* Кнопка */}
          <button
            type="button"
            onClick={registerTeacher}
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 py-3 font-semibold transition"
          >
            {loading
              ? "Регистрация..."
              : "Подать заявку"}
          </button>

          {/* Сообщение */}
          {message && (
            <div className="rounded-xl bg-[#1A2438] border border-slate-700 p-4 text-sm text-slate-300">
              {message}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}