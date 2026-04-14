"use client";

import { useState, useRef, useEffect, useCallback } from "react";

interface Suggestion {
  tmtId: string;
  tradeName: string;
  genericName: string | null;
  company: string;
  form: string | null;
  formProperty: string | null;
  route: string | null;
}

interface DrugIngredient {
  ordinal: number;
  strength: string | null;
  perUnit: string | null;
  ingredient: { name: string };
}

interface DrugDetail {
  tmtId: string;
  fsn: string;
  tradeName: string;
  company: string;
  country: string | null;
  form: string | null;
  formProperty: string | null;
  route: string | null;
  packageSize: string | null;
  packageUnit: string | null;
  genericName: string | null;
  ingredientCount: number;
  isMultiIngredient: boolean;
  invalid: boolean;
  ingredients: DrugIngredient[];
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [drug, setDrug] = useState<DrugDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=15`);
    const data = await res.json();
    setSuggestions(data);
    setShowSuggestions(true);
    setActiveIndex(-1);
  }, []);

  const selectDrug = async (tmtId: string) => {
    setShowSuggestions(false);
    setLoading(true);
    const res = await fetch(`/api/drug/${tmtId}`);
    const data: DrugDetail = await res.json();
    setDrug(data);
    setQuery(data.tradeName);
    setLoading(false);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleInputChange = (value: string) => {
    setQuery(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(value), 200);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      selectDrug(suggestions[activeIndex].tmtId);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  return (
    <main className="flex-1 bg-gray-50">
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="mb-8 text-center text-2xl font-bold text-gray-900">
          Thai FDA Drug Search
        </h1>

        <div ref={wrapperRef} className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
            placeholder="Search by trade name or ingredient..."
            className="w-full rounded-xl border-2 border-gray-200 bg-white px-5 py-3.5 text-base outline-none transition-colors focus:border-indigo-500"
          />

          {showSuggestions && (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-96 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg">
              {suggestions.length === 0 ? (
                <div className="px-5 py-4 text-sm text-gray-400">
                  No results found
                </div>
              ) : (
                suggestions.map((s, i) => (
                  <button
                    key={s.tmtId}
                    onClick={() => selectDrug(s.tmtId)}
                    className={`flex w-full items-center justify-between gap-3 border-b border-gray-50 px-5 py-3 text-left transition-colors last:border-0 hover:bg-indigo-50 ${
                      i === activeIndex ? "bg-indigo-50" : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-gray-900">
                        {s.tradeName}
                      </div>
                      {s.genericName && (
                        <div className="mt-0.5 truncate text-xs text-gray-500">
                          {s.genericName}
                        </div>
                      )}
                      <div className="mt-0.5 truncate text-xs text-gray-400">
                        {s.company}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {s.form && (
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">
                          {s.form}
                        </span>
                      )}
                      {s.route && (
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] text-blue-600">
                          {s.route}
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {loading && (
          <div className="mt-8 text-center text-sm text-gray-400">
            Loading...
          </div>
        )}

        {drug && !loading && (
          <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-1 flex items-start justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {drug.tradeName}
              </h2>
              <span className="shrink-0 rounded bg-gray-100 px-2 py-1 font-mono text-xs text-gray-500">
                {drug.tmtId}
              </span>
            </div>

            {drug.genericName && (
              <p className="mb-4 text-sm font-medium text-indigo-600">
                {drug.genericName}
              </p>
            )}

            <div className="mb-5 flex flex-wrap gap-2">
              {drug.form && (
                <span className="rounded-md bg-violet-100 px-2.5 py-1 text-xs font-medium text-violet-700">
                  {drug.form}
                  {drug.formProperty ? ` (${drug.formProperty})` : ""}
                </span>
              )}
              {drug.route && (
                <span className="rounded-md bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700">
                  {drug.route}
                </span>
              )}
              {drug.invalid && (
                <span className="rounded-md bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
                  Invalid
                </span>
              )}
              {drug.isMultiIngredient && (
                <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700">
                  Combination
                </span>
              )}
            </div>

            <div className="mb-5 grid grid-cols-2 gap-4">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                  Company
                </div>
                <div className="mt-0.5 text-sm font-medium">{drug.company}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                  Country
                </div>
                <div className="mt-0.5 text-sm font-medium">
                  {drug.country || "Thailand"}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                  Package
                </div>
                <div className="mt-0.5 text-sm font-medium">
                  {drug.packageSize || "-"} {drug.packageUnit || ""}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                  Ingredients
                </div>
                <div className="mt-0.5 text-sm font-medium">
                  {drug.ingredientCount}
                </div>
              </div>
            </div>

            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Ingredients
            </div>
            <div className="space-y-1">
              {drug.ingredients.length === 0 ? (
                <div className="text-sm text-gray-400">No ingredients</div>
              ) : (
                drug.ingredients.map((di, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2"
                  >
                    <span className="text-sm font-medium text-gray-800">
                      {di.ingredient.name}
                    </span>
                    <span className="text-sm text-gray-500">
                      {di.strength || ""}
                      {di.perUnit ? ` / ${di.perUnit}` : ""}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 rounded-lg bg-gray-50 px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
                FSN
              </div>
              <div className="mt-0.5 break-all text-xs text-gray-500">
                {drug.fsn}
              </div>
            </div>
          </div>
        )}

        {!drug && !loading && (
          <p className="mt-16 text-center text-sm text-gray-400">
            Type at least 2 characters to search
          </p>
        )}
      </div>
    </main>
  );
}
