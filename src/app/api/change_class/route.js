import { NextResponse } from "next/server";
import prisma from "../../../../prisma/prisma";

export async function PUT(req) {
  try {
    const { schoolId, level, variant, academicYear, nextLevel, nextVariant } =
      await req.json();

    // VALIDATION
    if (!schoolId || !level || !academicYear || !nextLevel?.trim()) {
      return NextResponse.json(
        {
          error: "schoolId, level, academicYear and nextLevel are required.",
        },
        { status: 400 },
      );
    }

    const currentLevel = level.trim();
    const newLevel = nextLevel.trim();
    const newVariant = nextVariant?.trim() || null;

    // FIND STUDENTS MATCHING CURRENT CLASS
    const whereClause = {
      schoolId: Number(schoolId),
      level: currentLevel,
      academicYear,
      variant: variant?.trim() || null,
    };

    const students = await prisma.student.findMany({
      where: whereClause,
      select: {
        id: true,
      },
    });

    if (students.length === 0) {
      return NextResponse.json(
        {
          error: "No students found for the selected class.",
        },
        { status: 404 },
      );
    }

    // UPDATE ONLY CLASS INFORMATION
    const result = await prisma.student.updateMany({
      where: whereClause,
      data: {
        level: newLevel,
        variant: newVariant,
      },
    });

    return NextResponse.json(
      {
        message: `${result.count} student(s) successfully changed from ${currentLevel}${
          variant ? ` - ${variant}` : ""
        } to ${newLevel}${
          newVariant ? ` - ${newVariant}` : ""
        }. All academic records have been preserved.`,
        updatedCount: result.count,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error changing student class:", error);

    return NextResponse.json(
      {
        error: "Failed to change student class.",
        details: error.message,
      },
      { status: 500 },
    );
  }
}
