import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Menu, Search, Sun, Moon, HelpCircle } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import NotificationBell from "../layout/NotificationBell";
import { BrandLogo } from "../common/BrandLogo";
import { GlobalSearchDialog } from "./GlobalSearchDialog";
import { UserProfileDropdown } from "./UserProfileDropdown";

interface DashboardHeaderProps {
  onMobileMenuOpen: () => void;
}

export function DashboardHeader({ onMobileMenuOpen }: DashboardHeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      <header className="flex h-14 w-full min-w-0 shrink-0 items-center gap-3 overflow-hidden border-b border-border bg-card px-4 z-30">
        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={onMobileMenuOpen}
          aria-label="Open navigation menu"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Brand mark */}
        <NavLink
          to="/dashboard"
          className="flex items-center shrink-0 lg:w-[228px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-md"
        >
          <BrandLogo size="sm" />
        </NavLink>

        {/* Centered global search pill (matches chimp-mail AdminHeader) */}
        <div className="flex flex-1 items-center justify-center">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-8 w-full max-w-md items-center justify-between gap-2 rounded-full border border-border/80 bg-muted/50 px-3 text-sm text-muted-foreground transition-colors hover:border-border hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 cursor-text"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate text-[13px]">Search workspace...</span>
            </span>
            <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right utility actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <NavLink
            to="/dashboard/settings"
            className="hidden md:inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
          >
            <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
            Help
          </NavLink>

          <NotificationBell />

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            aria-pressed={theme === "dark"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4 text-amber-400" />
            )}
          </button>

          <UserProfileDropdown />
        </div>
      </header>

      <GlobalSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
