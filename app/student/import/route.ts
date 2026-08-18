import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function generatePassword() {
  return Math.random().toString(36).slice(-8) + "A1!";
}

async function getNextStudentCode() {
  const { data } = await supabaseAdmin
    .from("students")
    .select("student_code")
    .like("student_code", "IQ-%")
    .order("student_code", { ascending: false })
    .limit(1);

  if (!data || data.length === 0) {
    return "IQ-001";
  }

  const last = data[0].student_code;
  const number = parseInt(last.replace("IQ-", ""), 10);

  return `IQ-${String(number + 1).padStart(3, "0")}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const classId = Number(body.classId);
    const names = body.names;

    if (!classId || !Array.isArray(names)) {
      return NextResponse.json(
        { error: "Не передан класс или список учеников" },
        { status: 400 }
      );
    }

    const cleanNames = names
      .map((name: unknown) =>
        typeof name === "string" ? name.trim() : ""
      )
      .filter(Boolean);

    if (cleanNames.length === 0) {
      return NextResponse.json(
        { error: "CSV не содержит ФИО учеников" },
        { status: 400 }
      );
    }

    const result = [];

    for (const fullName of cleanNames) {
      const studentCode = await getNextStudentCode();
      const password = generatePassword();

      // Для MVP используем технический email.
      const email = `${studentCode.toLowerCase()}@student.inquest.local`;

      const { data: authData, error: authError } =
        await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
            role: "student",
          },
        });

      if (authError || !authData.user) {
        return NextResponse.json(
          {
            error:
              authError?.message ||
              `Не удалось создать ученика ${fullName}`,
          },
          { status: 400 }
        );
      }

      const authId = authData.user.id;

      // profiles создаст триггер автоматически.
      // Но для надёжности проверяем его наличие.
      const { error: profileError } = await supabaseAdmin
        .from("profiles")
        .upsert({
          id: authId,
          full_name: fullName,
          role: "student",
        });

      if (profileError) {
        await supabaseAdmin.auth.admin.deleteUser(authId);

        return NextResponse.json(
          { error: profileError.message },
          { status: 400 }
        );
      }

      const { data: student, error: studentError } =
        await supabaseAdmin
          .from("students")
          .insert({
            class_id: classId,
            full_name: fullName,
            auth_id: authId,
            student_code: studentCode,
          })
          .select("id, class_id, full_name, auth_id, student_code")
          .single();

      if (studentError) {
        await supabaseAdmin.auth.admin.deleteUser(authId);

        return NextResponse.json(
          { error: studentError.message },
          { status: 400 }
        );
      }

      result.push({
        ...student,
        password,
      });
    }

    return NextResponse.json({
      success: true,
      students: result,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Ошибка импорта учеников" },
      { status: 500 }
    );
  }
}