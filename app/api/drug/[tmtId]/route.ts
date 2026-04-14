import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ tmtId: string }> }
) {
  const { tmtId } = await params;

  const drug = await prisma.drug.findUnique({
    where: { tmtId },
    include: {
      ingredients: {
        include: { ingredient: true },
        orderBy: { ordinal: "asc" },
      },
    },
  });

  if (!drug) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(drug);
}
