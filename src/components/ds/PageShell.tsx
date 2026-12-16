import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronRight } from "@/lib/icons";
import type { ReactNode } from "react";

/*
 * DS02 page shell — breadcrumb appears only from the third navigation level.
 * Module roots stay clean, project details show a back link from the page itself.
 */

/*
 * Module metadata used when building third-level breadcrumb trails.
 */
const MODULES: Record<string, { label: string; to: string }> = {
  cost: { label: "Cost", to: "/cost" },
};

/** Sub-page between the module and the record, e.g. Cost › Budget management › 2026 budget. */
const SECTIONS: Record<string, { label: string; to: string; search?: Record<string, string> }> = {
  "cost/budgets": { label: "Budget management", to: "/cost", search: { tab: "budgets" } },
};

type BreadcrumbItem = { label: string; to?: string; params?: Record<string, string>; search?: Record<string, string> };


function pathSegments(pathname: string) {
  return pathname.split("/").filter(Boolean);
}

function buildTrail(pathname: string, current?: string): BreadcrumbItem[] {
  const segments = pathSegments(pathname);
  const module = MODULES[segments[0] ?? ""];
  if (!current || segments.length < 3 || !module) return [];

  const trail: BreadcrumbItem[] = [{ label: module.label, to: module.to }];
  const section = SECTIONS[`${segments[0]}/${segments[1]}`];
  if (section) trail.push(section);

  trail.push({ label: current });
  return trail;
}

/** True only for third-level pages such as Portfolio > Project > Page. */
export function hasBreadcrumb(pathname: string, current?: string) {
  return Boolean(current && pathSegments(pathname).length >= 3);
}

export function Breadcrumbs({ current }: { current?: string }) {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  if (!hasBreadcrumb(pathname, current)) return null;
  const trail = buildTrail(pathname, current);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-breadcrumb-muted">
      {trail.map((item, index) => {
        const isLast = index === trail.length - 1;
        return (
          <span key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
            {item.to && !isLast ? (
              <Link to={item.to as never} params={item.params as never} search={item.search as never} className="transition-colors hover:text-breadcrumb-hover">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? "text-breadcrumb-current" : undefined}>{item.label}</span>
            )}
            {!isLast && <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden />}
          </span>
        );
      })}
    </nav>
  );
}

export function PageShell({
  current, title, subtitle, actions, children,
}: {
  current?: string;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div>
      <div className="mb-4">
        <Breadcrumbs current={current} />
        {(title || actions) && (
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <div>
              {title && <h1 className="text-xl font-medium text-foreground">{title}</h1>}
              {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
