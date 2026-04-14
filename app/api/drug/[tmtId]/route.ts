import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ tmtId: string }> }) {
  try {
    const { tmtId } = await params;

    const drug = await prisma.drug.findUnique({
      where: { tmtId },
      select: {
        tmtId: true,
        fsn: true,
        tradeName: true,
        company: true,
        country: true,
        form: true,
        formProperty: true,
        route: true,
        packageSize: true,
        packageUnit: true,
        genericName: true,
        ingredientCount: true,
        isMultiIngredient: true,
        invalid: true,
        ingredients: {
          select: {
            ordinal: true,
            strength: true,
            perUnit: true,
            ingredient: { select: { name: true } },
          },
          orderBy: { ordinal: "asc" },
        },
      },
    });

    if (!drug) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(drug);
  } catch (err) {
    console.error("Drug detail failed:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
