"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useLocale } from "@/lib/locale-context";
import { type Dict } from "@/lib/i18n";

const API_ENDPOINTS = [
  {
    method: "GET",
    path: "/api/search",
    descKey: "apiSearchDesc" as keyof Dict,
    params: [
      { name: "q", type: "string", required: true, descKey: "paramQuery" as keyof Dict },
      { name: "limit", type: "number", required: false, descKey: "paramLimit50" as keyof Dict },
      { name: "offset", type: "number", required: false, descKey: "paramOffset" as keyof Dict },
      { name: "routes", type: "string", required: false, descKey: "paramRoutes" as keyof Dict },
      { name: "forms", type: "string", required: false, descKey: "paramForms" as keyof Dict },
      {
        name: "combination",
        type: "boolean",
        required: false,
        descKey: "paramCombination" as keyof Dict,
      },
    ],
    example: "/api/search?q=paracetamol&limit=10",
  },
  {
    method: "GET",
    path: "/api/drug/[tmtId]",
    descKey: "apiDrugDesc" as keyof Dict,
    params: [
      { name: "tmtId", type: "string", required: true, descKey: "paramTmtId" as keyof Dict },
    ],
    example: "/api/drug/227865",
  },
  {
    method: "GET",
    path: "/api/stats",
    descKey: "apiStatsDesc" as keyof Dict,
    params: [],
    example: "/api/stats",
  },
  {
    method: "GET",
    path: "/api/ingredients",
    descKey: "apiIngredientsDesc" as keyof Dict,
    params: [
      {
        name: "q",
        type: "string",
        required: false,
        descKey: "paramQueryOptional" as keyof Dict,
      },
      { name: "limit", type: "number", required: false, descKey: "paramLimit100" as keyof Dict },
      { name: "offset", type: "number", required: false, descKey: "paramOffset" as keyof Dict },
    ],
    example: "/api/ingredients?q=paracetamol",
  },
  {
    method: "GET",
    path: "/api/ingredients/[name]/drugs",
    descKey: "apiIngredientDrugsDesc" as keyof Dict,
    params: [
      {
        name: "name",
        type: "string",
        required: true,
        descKey: "paramIngredientName" as keyof Dict,
      },
      { name: "limit", type: "number", required: false, descKey: "paramLimit100" as keyof Dict },
      { name: "offset", type: "number", required: false, descKey: "paramOffset" as keyof Dict },
    ],
    example: "/api/ingredients/paracetamol/drugs",
  },
];

export default function ApiDocsPage() {
  const { t } = useLocale();
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      <p className="text-[14px] text-muted-foreground">{t.apiDescription}</p>

      {API_ENDPOINTS.map((ep, i) => (
        <Card key={i} className="overflow-hidden">
          <button
            className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/30"
            onClick={() => setExpandedIndex(expandedIndex === i ? null : i)}
          >
            <Badge className="shrink-0 font-mono text-[11px]">{ep.method}</Badge>
            <span className="flex-1 font-mono text-[13px] font-medium text-foreground">
              {ep.path}
            </span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`shrink-0 text-muted-foreground transition-transform ${expandedIndex === i ? "rotate-180" : ""}`}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {expandedIndex === i && (
            <CardContent className="border-t border-border/30 pt-4 animate-in fade-in duration-150">
              <p className="mb-4 text-[13px] text-muted-foreground">{t[ep.descKey]}</p>

              <div className="mb-4">
                <h4 className="mb-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                  {t.apiParameters}
                </h4>
                {ep.params.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">{t.apiNoParams}</p>
                ) : (
                  <div className="space-y-1.5">
                    {ep.params.map((p) => (
                      <div
                        key={p.name}
                        className="flex items-start gap-2 rounded-lg bg-muted/30 px-3 py-2"
                      >
                        <code className="shrink-0 text-[12px] font-semibold text-primary">
                          {p.name}
                        </code>
                        <Badge variant="outline" className="shrink-0 text-[10px]">
                          {p.type}
                        </Badge>
                        {p.required && (
                          <Badge variant="destructive" className="shrink-0 text-[10px]">
                            {t.apiRequired}
                          </Badge>
                        )}
                        <span className="flex-1 text-[12px] text-muted-foreground">
                          {t[p.descKey]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="mb-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                  {t.apiExample}
                </h4>
                <code className="block rounded-lg bg-muted/50 px-3 py-2 font-mono text-[12px] text-foreground">
                  {ep.example}
                </code>
              </div>
            </CardContent>
          )}
        </Card>
      ))}
    </div>
  );
}
