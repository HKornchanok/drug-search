import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const limit = Math.min(Number(req.nextUrl.searchParams.get("limit")) || 10, 50);
  if (q.length < 2) return NextResponse.json([]);

  const drugs = await prisma.drug.findMany({
    where: {
      invalid: false,
      OR: [
        { tradeName: { contains: q, mode: "insensitive" } },
        { genericName: { contains: q, mode: "insensitive" } },
      ],
    },
    select: {
      tmtId: true,
      tradeName: true,
      genericName: true,
      company: true,
      form: true,
      formProperty: true,
      route: true,
    },
    take: limit,
    orderBy: { tradeName: "asc" },
  });

  return NextResponse.json(drugs);
}
