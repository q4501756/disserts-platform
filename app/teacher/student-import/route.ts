import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function generatePassword() {
  return Math.random().toString(36).slice(-6);
}

async function getNextStudentCode() {
  console.log("[IMPORT] Получаем следующий student_code...");

  const { data, error } = await supabaseAdmin
    .from("students")
    .select("student_code")
    .like("student_code", "IQ-%")
    .order("student_code", { ascending: false })
    .limit(1);

  if (error) {
    console.error("[IMPORT] Ошибка получения student_code:", error);
    throw new Error(error.message);
  }

  if (!data || data.length === 0) {
    console.log("[IMPORT] Первый ученик → IQ-001");
    return "IQ-001";
  }

  const last = data[0].student_code;
  const number = parseInt(last.replace("IQ-", ""), 10);

  if (isNaN(number)) {
    console.error("[IMPORT] Некорректный последний код:", last);
    return "IQ-001";
  }

  const nextCode = `IQ-${String(number + 1).padStart(3, "0")}`;

  console.log("[IMPORT] Последний код:", last);
  console.log("[IMPORT] Следующий код:", nextCode);

  return nextCode;
}

export async function POST(request: Request) {
  console.log("=================================");
  console.log("[IMPORT] POST /teacher/student-import");
  console.log("=================================");

  try {
    const body = await request.json();

    console.log("[IMPORT] Получено body:", body);

    const classId = Number(body.classId);
    const names = body.names;

    console.log("[IMPORT] classId:", classId);
    console.log("[IMPORT] names:", names);

    if (!classId || !Array.isArray(names)) {
      console.error("[IMPORT] Некорректные входные данные");

      return NextResponse.json(
        {
          error: "Не передан класс или список учеников",
        },
        { status: 400 }
      );
    }

    const cleanNames = names
      .map((name: unknown) =>
        typeof name === "string" ? name.trim() : ""
      )
      .filter(Boolean);

    console.log("[IMPORT] Очищенные имена:", cleanNames);

    if (cleanNames.length === 0) {
      console.error("[IMPORT] Список учеников пуст");

      return NextResponse.json(
        {
          error: "CSV не содержит ФИО учеников",
        },
        { status: 400 }
      );
    }

    // Проверяем класс
    console.log("[IMPORT] Проверяем класс:", classId);

    const { data: classData, error: classError } =
      await supabaseAdmin
        .from("classes")
        .select("id")
        .eq("id", classId)
        .single();

    if (classError || !classData) {
      console.error("[IMPORT] Класс не найден:", classError);

      return NextResponse.json(
        {
          error: "Класс не найден",
          details: classError?.message,
        },
        { status: 404 }
      );
    }

    console.log("[IMPORT] Класс найден");

    const result = [];

    for (const fullName of cleanNames) {
      console.log("---------------------------------");
      console.log("[IMPORT] Создаём ученика:", fullName);

      const studentCode = await getNextStudentCode();
      const password = generatePassword();

      const email =
        `${studentCode.toLowerCase()}@student.inquest.local`;

      console.log("[IMPORT] Код:", studentCode);
      console.log("[IMPORT] Email:", email);

      // Создание пользователя Supabase Auth
      console.log("[IMPORT] Создаём Auth пользователя...");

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
        console.error(
          "[IMPORT] ОШИБКА CREATE USER:",
          authError
        );

        return NextResponse.json(
          {
            error:
              authError?.message ||
              `Не удалось создать ученика ${fullName}`,
            stage: "auth.createUser",
            student: fullName,
            code: studentCode,
          },
          { status: 400 }
        );
      }

      const authId = authData.user.id;

      console.log(
        "[IMPORT] Auth пользователь создан:",
        authId
      );

      // Проверяем, создался ли profile через trigger
      console.log("[IMPORT] Проверяем profile...");

      const { data: profile, error: profileError } =
        await supabaseAdmin
          .from("profiles")
          .select("id, full_name, role")
          .eq("id", authId)
          .single();

      if (profileError || !profile) {
        console.error(
          "[IMPORT] PROFILE НЕ СОЗДАЛСЯ:",
          profileError
        );

        // Удаляем Auth пользователя,
        // чтобы не оставлять неполную запись
        await supabaseAdmin.auth.admin.deleteUser(authId);

        return NextResponse.json(
          {
            error: "Профиль ученика не создался",
            details: profileError?.message,
            stage: "profiles",
            authId,
            student: fullName,
          },
          { status: 500 }
        );
      }

      console.log("[IMPORT] Profile создан:", profile);

      // Создание записи students
      console.log("[IMPORT] Создаём запись students...");

      const {
        data: student,
        error: studentError,
      } = await supabaseAdmin
        .from("students")
        .insert({
          class_id: classId,
          full_name: fullName,
          auth_id: authId,
          student_code: studentCode,
        })
        .select(
          "id, class_id, full_name, auth_id, student_code"
        )
        .single();

      if (studentError || !student) {
        console.error(
          "[IMPORT] ОШИБКА INSERT students:",
          studentError
        );

        await supabaseAdmin.auth.admin.deleteUser(authId);

        return NextResponse.json(
          {
            error:
              studentError?.message ||
              "Не удалось создать ученика",
            details: studentError,
            stage: "students.insert",
            student: fullName,
            code: studentCode,
          },
          { status: 400 }
        );
      }

      console.log(
        "[IMPORT] Ученик создан:",
        student
      );

      result.push({
        id: student.id,
        class_id: student.class_id,
        full_name: student.full_name,
        student_code: student.student_code,
        password,
      });
    }

    console.log("---------------------------------");
    console.log(
      "[IMPORT] УСПЕШНО. Создано:",
      result.length
    );
    console.log("---------------------------------");

    return NextResponse.json({
      success: true,
      students: result,
    });
  } catch (error) {
    console.error("=================================");
    console.error("[IMPORT] КРИТИЧЕСКАЯ ОШИБКА:");
    console.error(error);
    console.error("=================================");

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Ошибка импорта учеников",
        stage: "unexpected",
      },
      { status: 500 }
    );
  }
}