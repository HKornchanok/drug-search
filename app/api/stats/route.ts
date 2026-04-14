import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [total, validCount, byForm, byRoute, byCountry] = await Promise.all([
      prisma.drug.count(),
      prisma.drug.count({ where: { invalid: false } }),
      prisma.drug.groupBy({ by: ["form"], _count: true, orderBy: { _count: { form: "desc" } } }),
      prisma.drug.groupBy({
        by: ["route"],
        where: { invalid: false },
        _count: true,
        orderBy: { _count: { route: "desc" } },
      }),
      prisma.drug.groupBy({
        by: ["country"],
        where: { invalid: false, country: { not: null } },
        _count: true,
        orderBy: { _count: { country: "desc" } },
        take: 20,
      }),
    ]);

    const ingredientCount = await prisma.ingredient.count();

    return NextResponse.json({
      total,
      valid: validCount,
      invalid: total - validCount,
      ingredients: ingredientCount,
      byForm: byForm.map((f) => ({ form: f.form, count: f._count })),
      byRoute: byRoute.map((r) => ({ route: r.route, count: r._count })),
      topCountries: byCountry.map((c) => ({ country: c.country, count: c._count })),
    });
  } catch (err) {
    console.error("Stats failed:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
