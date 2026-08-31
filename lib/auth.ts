import { supabase } from "@/lib/supabase";

export type UserRole = "admin" | "teacher" | "student";

export async function getCurrentUserRole(): Promise<UserRole | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Ошибка получения профиля:", error);
    return null;
  }

  if (!profile) {
    console.error("Профиль пользователя не найден.");
    return null;
  }

  return profile.role as UserRole;
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<UserRole | null> {
  const role = await getCurrentUserRole();

  if (!role) {
    window.location.href = "/login";
    return null;
  }

  if (!allowedRoles.includes(role)) {
    // Неправильная роль — просто отправляем
    // на собственный кабинет пользователя.

    if (role === "admin") {
      window.location.href = "/admin";
    } else if (role === "teacher") {
      window.location.href = "/teacher";
    } else if (role === "student") {
      window.location.href = "/student";
    }

    return null;
  }

  return role;
}