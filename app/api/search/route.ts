import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const VALID_ROUTES = new Set([
  "oral",
  "parenteral",
  "topical",
  "ophthalmic",
  "inhalation",
  "nasal",
  "otic",
  "vaginal",
  "rectal",
  "oromucosal",
  "sublingual",
  "transdermal",
  "otic/ophthalmic",
]);

const VALID_FORMS = new Set([
  "tablet",
  "capsule",
  "solution",
  "suspension",
  "cream",
  "syrup",
  "ointment",
  "gel",
  "powder",
  "drops",
  "injection",
  "patch",
]);

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";
    const limit = Math.min(Number(req.nextUrl.searchParams.get("limit")) || 20, 50);
    const offset = Math.max(Number(req.nextUrl.searchParams.get("offset")) || 0, 0);
    const routes = req.nextUrl.searchParams
      .get("routes")
      ?.split(",")
      .filter((r) => VALID_ROUTES.has(r));
    const forms = req.nextUrl.searchParams
      .get("forms")
      ?.split(",")
      .filter((f) => VALID_FORMS.has(f));
    const combination = req.nextUrl.searchParams.get("combination");
    if (q.length < 2) return NextResponse.json([]);

    const select = {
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
        orderBy: { ordinal: "asc" as const },
      },
    } as const;

    const baseWhere: Record<string, unknown> = { invalid: false };
    if (routes?.length) baseWhere.route = { in: routes };
    if (forms?.length) baseWhere.form = { in: forms };
    if (combination === "true") baseWhere.isMultiIngredient = true;
    if (combination === "false") baseWhere.isMultiIngredient = false;

    const fetchLimit = offset + limit;
    const all: Map<string, (typeof tier1)[number]> = new Map();

    // Tier 1: prefix matches
    const tier1 = await prisma.drug.findMany({
      where: {
        ...baseWhere,
        OR: [
          { tradeName: { startsWith: q, mode: "insensitive" } },
          { genericName: { startsWith: q, mode: "insensitive" } },
        ],
      },
      select,
      take: fetchLimit,
      orderBy: { tradeName: "asc" },
    });
    for (const d of tier1) all.set(d.tmtId, d);

    if (all.size < fetchLimit) {
      // Tier 2: contains matches
      const tier2 = await prisma.drug.findMany({
        where: {
          ...baseWhere,
          tmtId: { notIn: [...all.keys()] },
          OR: [
            { tradeName: { contains: q, mode: "insensitive" } },
            { genericName: { contains: q, mode: "insensitive" } },
          ],
        },
        select,
        take: fetchLimit - all.size,
        orderBy: { tradeName: "asc" },
      });
      for (const d of tier2) all.set(d.tmtId, d);
    }

    if (all.size < fetchLimit) {
      // Tier 3: ingredient name matches
      const tier3 = await prisma.drug.findMany({
        where: {
          ...baseWhere,
          tmtId: { notIn: [...all.keys()] },
          ingredients: {
            some: {
              ingredient: { name: { contains: q, mode: "insensitive" } },
            },
          },
        },
        select,
        take: fetchLimit - all.size,
        orderBy: { tradeName: "asc" },
      });
      for (const d of tier3) all.set(d.tmtId, d);
    }

    const results = [...all.values()].slice(offset, offset + limit);
    return NextResponse.json(results);
  } catch (err) {
    console.error("Search failed:", err);
    return NextResponse.json([], { status: 500 });
  }
}
