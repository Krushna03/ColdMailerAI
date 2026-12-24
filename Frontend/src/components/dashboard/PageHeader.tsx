import { type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "../../lib/utils";

interface PageHeaderProps {
  title: string;
  backTo?: string;
  backLabel?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * Sticky h-[50px] sub-header bar shared by all dashboard pages.
 * Its bottom border aligns pixel-for-pixel with DashboardSidebar's top action row.
 */
export function PageHeader({
  title,
  backTo,
  backLabel = "Back",
  badge,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "sticky top-0 z-20 flex h-[50px] w-full shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-3 sm:px-4 lg:px-6",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {backTo && (
          <>
            <NavLink
              to={backTo}
              aria-label={backLabel}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </NavLink>
            <span className="h-4 w-px bg-border shrink-0" />
          </>
        )}
        <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
          {title}
        </h1>
        {badge && <div className="shrink-0">{badge}</div>}
      </div>

      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </div>
  );
}
