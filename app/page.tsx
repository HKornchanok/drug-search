"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardAction,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { type Locale, type Dict, getDict, localizeForm, localizeFormProperty } from "@/lib/i18n";

function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      width="16"
      height="16"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

const ROUTE_OPTIONS = [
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
] as const;

const FORM_OPTIONS = [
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
] as const;

interface SuggestionIngredient {
  strength: string | null;
  perUnit: string | null;
  ingredient: { name: string };
}

interface Suggestion {
  tmtId: string;
  tradeName: string;
  genericName: string | null;
  company: string;
  form: string | null;
  formProperty: string | null;
  route: string | null;
  isMultiIngredient: boolean;
  ingredients: SuggestionIngredient[];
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
  const [locale, setLocale] = useState<Locale>("en");
  const t: Dict = getDict(locale);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [drug, setDrug] = useState<DrugDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [filterRoutes, setFilterRoutes] = useState<Set<string>>(new Set());
  const [filterForms, setFilterForms] = useState<Set<string>>(new Set());
  const [filterCombination, setFilterCombination] = useState<boolean | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const loadingMoreRef = useRef(false);
  const serverOffsetRef = useRef(0);
  const PAGE_SIZE = 20;

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    return () => clearTimeout(debounceRef.current);
  }, []);

  const activeFilterCount =
    filterRoutes.size + filterForms.size + (filterCombination !== null ? 1 : 0);

  const toggleFilter = (
    set: Set<string>,
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    value: string,
  ) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    setter(next);
  };

  const buildParams = useCallback(
    (q: string, offset: number) => {
      const params = new URLSearchParams({
        q,
        limit: String(PAGE_SIZE),
        offset: String(offset),
      });
      if (filterRoutes.size > 0) params.set("routes", [...filterRoutes].join(","));
      if (filterForms.size > 0) params.set("forms", [...filterForms].join(","));
      if (filterCombination !== null) params.set("combination", String(filterCombination));
      return params;
    },
    [filterRoutes, filterForms, filterCombination],
  );

  const fetchSuggestions = useCallback(
    async (q: string) => {
      if (q.length < 2) {
        setSuggestions([]);
        setShowSuggestions(false);
        setHasMore(false);
        return;
      }
      try {
        const res = await fetch(`/api/search?${buildParams(q, 0)}`);
        if (!res.ok) return;
        const data = await res.json();
        serverOffsetRef.current = data.length;
        setSuggestions(data);
        setHasMore(data.length >= PAGE_SIZE);
        setShowSuggestions(true);
        setActiveIndex(-1);
      } catch {}
    },
    [buildParams],
  );

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMore || query.length < 2) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/search?${buildParams(query, serverOffsetRef.current)}`);
      if (!res.ok) return;
      const data = await res.json();
      serverOffsetRef.current += data.length;
      setSuggestions((prev) => {
        const ids = new Set(prev.map((d) => d.tmtId));
        const newItems = data.filter((d: Suggestion) => !ids.has(d.tmtId));
        return [...prev, ...newItems];
      });
      setHasMore(data.length >= PAGE_SIZE);
    } catch {
    } finally {
      setLoadingMore(false);
      loadingMoreRef.current = false;
    }
  }, [hasMore, query, buildParams]);

  const selectDrug = useCallback(async (tmtId: string) => {
    setShowSuggestions(false);
    setLoading(true);
    try {
      const res = await fetch(`/api/drug/${tmtId}`);
      if (!res.ok) return;
      const data: DrugDetail = await res.json();
      setDrug(data);
      setQuery(data.tradeName);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node))
        setShowSuggestions(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const prevFiltersRef = useRef({ filterRoutes, filterForms, filterCombination });
  useEffect(() => {
    const prev = prevFiltersRef.current;
    const changed =
      prev.filterRoutes !== filterRoutes ||
      prev.filterForms !== filterForms ||
      prev.filterCombination !== filterCombination;
    prevFiltersRef.current = { filterRoutes, filterForms, filterCombination };
    if (changed && showSuggestions && query.length >= 2) {
      fetchSuggestions(query);
    }
  }, [filterRoutes, filterForms, filterCombination, fetchSuggestions, showSuggestions, query]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const handleScroll = () => {
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 100) {
        loadMore();
      }
    };
    el.addEventListener("scroll", handleScroll);
    return () => el.removeEventListener("scroll", handleScroll);
  }, [loadMore]);

  const handleInputChange = (value: string) => {
    setQuery(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(value), 200);
  };

  const scrollToActive = useCallback((index: number) => {
    const el = listRef.current;
    if (!el) return;
    const items = el.querySelectorAll("[data-suggestion]");
    const item = items[index] as HTMLElement | undefined;
    if (!item) return;
    const elTop = el.scrollTop;
    const elBottom = elTop + el.clientHeight;
    const itemTop = item.offsetTop;
    const itemBottom = itemTop + item.offsetHeight;
    if (itemBottom > elBottom) {
      el.scrollTop = itemBottom - el.clientHeight;
    } else if (itemTop < elTop) {
      el.scrollTop = itemTop;
    }
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => {
        const next = Math.min(i + 1, suggestions.length - 1);
        scrollToActive(next);
        if (next >= suggestions.length - 3 && hasMore) loadMore();
        return next;
      });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => {
        const next = Math.max(i - 1, 0);
        scrollToActive(next);
        return next;
      });
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      selectDrug(suggestions[activeIndex].tmtId);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-[680px] px-4 py-6 sm:px-5 sm:py-16">
        <div className="mb-6 flex justify-end">
          <Button
            variant="ghost"
            className="text-[13px] font-medium text-muted-foreground"
            onClick={() => setLocale(locale === "en" ? "th" : "en")}
          >
            {locale === "en" ? "TH ภาษาไทย" : "EN English"}
          </Button>
        </div>

        <div className="mb-10 text-center">
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-foreground">
            {t.title}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{t.subtitle}</p>
        </div>

        <div ref={wrapperRef} className="relative">
          <div className="flex gap-2">
            <Input
              role="combobox"
              aria-expanded={showSuggestions}
              aria-controls="suggestion-list"
              aria-activedescendant={activeIndex >= 0 ? suggestions[activeIndex]?.tmtId : undefined}
              aria-autocomplete="list"
              value={query}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              placeholder={t.searchPlaceholder}
              className="h-[48px] flex-1 rounded-xl border-border/60 bg-card px-4 text-[16px] font-normal shadow-sm transition-shadow placeholder:text-muted-foreground/50 focus-visible:shadow-md"
            />
            <Popover>
              <PopoverTrigger className="relative inline-flex h-[48px] w-[48px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border/60 bg-card shadow-sm transition-colors hover:bg-accent">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="4" x2="4" y1="21" y2="14" />
                  <line x1="4" x2="4" y1="10" y2="3" />
                  <line x1="12" x2="12" y1="21" y2="12" />
                  <line x1="12" x2="12" y1="8" y2="3" />
                  <line x1="20" x2="20" y1="21" y2="16" />
                  <line x1="20" x2="20" y1="12" y2="3" />
                  <line x1="2" x2="6" y1="14" y2="14" />
                  <line x1="10" x2="14" y1="8" y2="8" />
                  <line x1="18" x2="22" y1="16" y2="16" />
                </svg>
                {activeFilterCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {activeFilterCount}
                  </span>
                )}
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[280px] p-4">
                <div className="space-y-4">
                  <div>
                    <h4 className="mb-2 text-[12px] font-bold uppercase tracking-widest text-muted-foreground">
                      {t.filterRoute}
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      {ROUTE_OPTIONS.map((r) => (
                        <label
                          key={r}
                          className="flex cursor-pointer items-center gap-2 text-[13px]"
                        >
                          <Checkbox
                            checked={filterRoutes.has(r)}
                            onCheckedChange={() => toggleFilter(filterRoutes, setFilterRoutes, r)}
                          />
                          <span>{t[r]}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <Separator />
                  <div>
                    <h4 className="mb-2 text-[12px] font-bold uppercase tracking-widest text-muted-foreground">
                      {t.filterForm}
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      {FORM_OPTIONS.map((f) => (
                        <label
                          key={f}
                          className="flex cursor-pointer items-center gap-2 text-[13px]"
                        >
                          <Checkbox
                            checked={filterForms.has(f)}
                            onCheckedChange={() => toggleFilter(filterForms, setFilterForms, f)}
                          />
                          <span>{t[f]}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <Separator />
                  <div>
                    <h4 className="mb-2 text-[12px] font-bold uppercase tracking-widest text-muted-foreground">
                      {t.filterType}
                    </h4>
                    <div className="flex flex-col gap-2">
                      <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                        <Checkbox
                          checked={filterCombination === true}
                          onCheckedChange={() =>
                            setFilterCombination(filterCombination === true ? null : true)
                          }
                        />
                        <span>{t.combinationOnly}</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                        <Checkbox
                          checked={filterCombination === false}
                          onCheckedChange={() =>
                            setFilterCombination(filterCombination === false ? null : false)
                          }
                        />
                        <span>{t.singleOnly}</span>
                      </label>
                    </div>
                  </div>
                  {activeFilterCount > 0 && (
                    <>
                      <Separator />
                      <Button
                        variant="ghost"
                        className="w-full text-[13px]"
                        onClick={() => {
                          setFilterRoutes(new Set());
                          setFilterForms(new Set());
                          setFilterCombination(null);
                        }}
                      >
                        {t.clearFilters}
                      </Button>
                    </>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {showSuggestions && (
            <div
              ref={listRef}
              id="suggestion-list"
              role="listbox"
              className="absolute left-0 right-0 top-full z-10 mt-2 max-h-[50vh] sm:max-h-[70vh] overflow-y-auto rounded-xl border border-border/60 bg-card shadow-xl animate-in fade-in slide-in-from-top-2 duration-150"
            >
              {suggestions.length === 0 ? (
                <div className="px-5 py-5 text-center text-[14px] text-muted-foreground">
                  {t.noResults}
                </div>
              ) : (
                suggestions.map((s, i) => (
                  <button
                    key={s.tmtId}
                    id={s.tmtId}
                    role="option"
                    aria-selected={i === activeIndex}
                    data-suggestion
                    onClick={() => selectDrug(s.tmtId)}
                    className={`flex w-full items-start justify-between gap-4 border-b border-border/25 px-5 py-3 text-left transition-colors last:border-0 hover:bg-accent/50 ${
                      i === activeIndex ? "bg-accent/50" : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-semibold leading-snug text-foreground">
                        {s.tradeName}
                      </div>

                      <div className="mt-0.5 flex items-baseline gap-2 text-[13px] leading-normal">
                        {s.genericName && (
                          <span className="font-medium text-primary">{s.genericName}</span>
                        )}
                        <span className="truncate text-[12px] text-muted-foreground">
                          {s.company}
                        </span>
                      </div>

                      {s.ingredients.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {s.ingredients.map((di, j) => {
                            if (!di.strength) return null;
                            const isMatch = di.ingredient.name
                              .toLowerCase()
                              .includes(query.toLowerCase());
                            return (
                              <span
                                key={j}
                                className={`inline-flex items-baseline gap-1 rounded-md px-1.5 py-0.5 text-[11px] leading-none ${
                                  isMatch ? "bg-primary/10 ring-1 ring-primary/30" : "bg-muted/80"
                                }`}
                              >
                                <span
                                  className={
                                    isMatch ? "font-semibold text-primary" : "text-muted-foreground"
                                  }
                                >
                                  {di.ingredient.name}
                                </span>
                                <span
                                  className={`font-semibold tabular-nums ${
                                    isMatch ? "text-primary/80" : "text-foreground/80"
                                  }`}
                                >
                                  {di.strength}
                                  {di.perUnit ? ` / ${di.perUnit}` : ""}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="mt-0.5 flex shrink-0 flex-col items-end gap-1.5">
                      {s.form && (
                        <Badge variant="secondary" className="text-[11px]">
                          {localizeForm(s.form, locale)}
                        </Badge>
                      )}
                      {s.route && (
                        <Badge className="text-[11px]">{t[s.route as keyof Dict] ?? s.route}</Badge>
                      )}
                      {s.isMultiIngredient && (
                        <Badge variant="outline" className="text-[11px]">
                          {t.combination}
                        </Badge>
                      )}
                    </div>
                  </button>
                ))
              )}
              {loadingMore && (
                <div className="flex items-center justify-center gap-2 py-3 text-[12px] text-muted-foreground">
                  <Spinner className="text-primary" />
                  <span>{t.loadingMore}</span>
                </div>
              )}
              {!hasMore && suggestions.length > 0 && !loadingMore && (
                <div className="py-2 text-center text-[11px] text-muted-foreground/50">
                  {suggestions.length} {t.results}
                </div>
              )}
            </div>
          )}
        </div>

        {loading && (
          <div className="mt-12 flex items-center justify-center gap-2 text-[14px] text-muted-foreground animate-in fade-in duration-200">
            <Spinner className="text-primary" />
            <span>{t.loadingDetails}</span>
          </div>
        )}

        {drug && !loading && (
          <Card className="mt-8 shadow-sm animate-in fade-in slide-in-from-bottom-3 duration-300">
            <CardHeader className="pb-3">
              <div>
                <CardTitle className="text-[22px] font-bold leading-tight tracking-tight">
                  {drug.tradeName}
                </CardTitle>
                <CardDescription className="mt-1 text-[16px] font-semibold leading-normal text-primary">
                  {drug.genericName || "—"}
                </CardDescription>
              </div>
              <CardAction>
                <span className="rounded-md border border-border/60 bg-muted/40 px-2 py-1 font-mono text-[11px] font-medium text-muted-foreground">
                  TMT {drug.tmtId}
                </span>
              </CardAction>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="flex flex-wrap gap-1.5">
                {drug.form && (
                  <Badge variant="secondary" className="text-[12px]">
                    {localizeForm(drug.form, locale)}
                    {drug.formProperty
                      ? ` (${localizeFormProperty(drug.formProperty, locale)})`
                      : ""}
                  </Badge>
                )}
                {drug.route && (
                  <Badge className="text-[12px]">{t[drug.route as keyof Dict] ?? drug.route}</Badge>
                )}
                {drug.invalid && (
                  <Badge variant="destructive" className="text-[12px]">
                    {t.invalid}
                  </Badge>
                )}
                {drug.isMultiIngredient && (
                  <Badge variant="outline" className="text-[12px]">
                    {t.combination}
                  </Badge>
                )}
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-x-8 gap-y-5">
                <DetailItem label={t.company} value={drug.company} />
                <DetailItem label={t.country} value={drug.country || "Thailand"} />
                <DetailItem
                  label={t.package}
                  value={
                    drug.packageSize || drug.packageUnit
                      ? `${drug.packageSize || ""} ${drug.packageUnit || ""}`.trim()
                      : "—"
                  }
                />
                <DetailItem label={t.ingredients} value={String(drug.ingredientCount)} />
              </div>

              <Separator />

              <div>
                <h3 className="mb-3 text-[12px] font-bold uppercase tracking-widest text-muted-foreground">
                  {t.ingredients}
                </h3>
                {drug.ingredients.length === 0 ? (
                  <p className="text-[14px] italic text-muted-foreground">—</p>
                ) : (
                  <div className="space-y-1.5">
                    {drug.ingredients.map((di, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-lg border border-border/30 bg-muted/25 px-4 py-3"
                      >
                        <span className="text-[14px] font-medium leading-snug text-foreground">
                          {di.ingredient.name}
                        </span>
                        {(di.strength || di.perUnit) && (
                          <span className="text-[14px] font-semibold tabular-nums leading-snug text-primary">
                            {di.strength}
                            {di.perUnit ? (
                              <span className="font-normal text-muted-foreground">
                                {" "}
                                / {di.perUnit}
                              </span>
                            ) : null}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-border/30 bg-muted/15 px-4 py-3">
                <div className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                  {t.fsn}
                </div>
                <div className="mt-1.5 break-all text-[13px] leading-relaxed text-muted-foreground">
                  {drug.fsn}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {!drug && !loading && (
          <div className="mt-24 text-center">
            <p className="text-[14px] text-muted-foreground">{t.typeAtLeast}</p>
          </div>
        )}
      </div>
    </main>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-[14px] font-medium leading-snug text-foreground">{value}</div>
    </div>
  );
}
