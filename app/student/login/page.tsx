"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function StudentLoginPage() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();

    setError("");
    setLoading(true);

    const normalizedLogin = login.trim().toUpperCase();

    if (!/^IQ-\d{3}$/.test(normalizedLogin)) {
      setError("Введите логин в формате IQ-001.");
      setLoading(false);
      return;
    }

    if (!password) {
      setError("Введите пароль.");
      setLoading(false);
      return;
    }

    const email = `${normalizedLogin.toLowerCase()}@student.inquest.local`;

    const { data, error: loginError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (loginError || !data.user) {
      setError("Неверный логин или пароль.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } =
      await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      setError("Профиль ученика не найден.");
      setLoading(false);
      return;
    }

    if (profile.role !== "student") {
      await supabase.auth.signOut();
      setError("Эта учётная запись не является учётной записью ученика.");
      setLoading(false);
      return;
    }

    window.location.href = "/student";
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#07152B] p-6">
      <div className="w-full max-w-md bg-[#111827] rounded-2xl shadow-2xl p-8">

        <h1 className="text-3xl font-bold text-white text-center">
          Вход ученика
        </h1>

        <p className="text-slate-400 text-center mt-2 mb-8">
          Введите логин и пароль, полученные от учителя
        </p>

        <form onSubmit={handleLogin} className="space-y-5">

          <div>
            <label className="block text-sm text-slate-300 mb-2">
              Логин
            </label>

            <input
              type="text"
              required
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="IQ-001"
              autoCapitalize="characters"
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
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition rounded-xl py-3 font-semibold text-white"
          >
            {loading ? "Вход..." : "Войти"}
          </button>

        </form>
      </div>
    </div>
  );
}