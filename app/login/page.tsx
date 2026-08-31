"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
  e.preventDefault();
  setError("");

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    setError("Неверный адрес электронной почты или пароль.");
    return;
  }

  const userId = data.user.id;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

console.log("USER ID:", userId);
console.log("PROFILE:", profile);
console.log("PROFILE ERROR:", profileError);

if (profileError || !profile) {
  setError(profileError?.message || "Профиль пользователя не найден.");
  return;
}

  switch (profile.role) {
    case "admin":
      window.location.href = "/admin";
      break;

    case "teacher":
      window.location.href = "/teacher";
      break;

    case "student":
      window.location.href = "/student";
      break;

    default:
      setError("Неизвестная роль пользователя.");
  }
}

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#07152B] p-6">

      <div className="w-full max-w-md bg-[#111827] rounded-2xl shadow-2xl p-8">

        <h1 className="text-3xl font-bold text-white text-center mb-2">
          Вход в InQuest
        </h1>


<p className="text-center text-sm text-slate-400 mt-6">
  Вы ученик?{" "}
  <a
    href="/student/login"
    className="text-blue-400 hover:text-blue-300"
  >
    Войти по коду
  </a>
</p>



        <p className="text-slate-400 text-center mb-8">
          Введите данные своей учетной записи
        </p>

        <form onSubmit={handleLogin} className="space-y-5">

          <div>
            <label className="block text-sm text-slate-300 mb-2">
              Электронная почта
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-slate-800 border border-slate-700 px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-2">
              Пароль
            </label>

            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-slate-800 border border-slate-700 px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 transition rounded-xl py-3 font-semibold text-white"
          >
            Войти
          </button>

        </form>

      </div>

    </div>
  );



  
}