import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";
    const limit = Math.min(Number(req.nextUrl.searchParams.get("limit")) || 20, 100);
    const offset = Math.max(Number(req.nextUrl.searchParams.get("offset")) || 0, 0);

    if (q.length < 2) {
      const ingredients = await prisma.ingredient.findMany({
        select: { name: true, _count: { select: { drugs: true } } },
        orderBy: { name: "asc" },
        take: limit,
        skip: offset,
      });
      return NextResponse.json(
        ingredients.map((i) => ({ name: i.name, drugCount: i._count.drugs })),
      );
    }

    const ingredients = await prisma.ingredient.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      select: { name: true, _count: { select: { drugs: true } } },
      orderBy: { name: "asc" },
      take: limit,
      skip: offset,
    });

    return NextResponse.json(ingredients.map((i) => ({ name: i.name, drugCount: i._count.drugs })));
  } catch (err) {
    console.error("Ingredients search failed:", err);
    return NextResponse.json([], { status: 500 });
  }
}
