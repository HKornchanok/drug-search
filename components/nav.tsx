"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/locale-context";

export function Nav() {
  const pathname = usePathname();
  const { locale, setLocale, t } = useLocale();

  const tabs = [
    { href: "/experiment", label: t.tabExperiment },
    { href: "/api-docs", label: t.tabApi },
  ];

  return (
    <div className="mb-6 flex items-center justify-between">
      <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-md px-4 py-1.5 text-[13px] font-medium transition-colors ${
              pathname === tab.href
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
      <Button
        variant="ghost"
        className="text-[13px] font-medium text-muted-foreground"
        onClick={() => setLocale(locale === "en" ? "th" : "en")}
      >
        {locale === "en" ? "TH ภาษาไทย" : "EN English"}
      </Button>
    </div>
  );
}
