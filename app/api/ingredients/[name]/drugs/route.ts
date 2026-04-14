import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await params;
    const decodedName = decodeURIComponent(name);
    const limit = Math.min(Number(req.nextUrl.searchParams.get("limit")) || 20, 100);
    const offset = Math.max(Number(req.nextUrl.searchParams.get("offset")) || 0, 0);

    const drugs = await prisma.drug.findMany({
      where: {
        invalid: false,
        ingredients: {
          some: { ingredient: { name: { equals: decodedName, mode: "insensitive" } } },
        },
      },
      select: {
        tmtId: true,
        tradeName: true,
        genericName: true,
        company: true,
        form: true,
        formProperty: true,
        route: true,
        isMultiIngredient: true,
        ingredients: {
          select: {
            strength: true,
            perUnit: true,
            ingredient: { select: { name: true } },
          },
          orderBy: { ordinal: "asc" },
        },
      },
      orderBy: { tradeName: "asc" },
      take: limit,
      skip: offset,
    });

    return NextResponse.json(drugs);
  } catch (err) {
    console.error("Ingredient drugs failed:", err);
    return NextResponse.json([], { status: 500 });
  }
}
