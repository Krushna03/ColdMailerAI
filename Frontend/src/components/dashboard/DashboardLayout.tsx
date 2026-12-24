import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import DashboardSidebar from "./DashboardSidebar";
import { DashboardHeader } from "./DashboardHeader";
import { useCurrentUser } from "../../hooks/useUser";
import { Toaster } from "../ui/toaster";
import { TooltipProvider } from "../ui/tooltip";
import { RootState } from "../../context/store";
import { ThemeProvider, useTheme } from "../../context/ThemeContext";
import { UpgradeModalProvider } from "../../context/UpgradeModalContext";
import CompleteProfilePromptModal from "../onboarding/CompleteProfilePromptModal";
import { cn } from "../../lib/utils";

const SIDEBAR_COLLAPSED_KEY = "coldmailer_sidebar_collapsed";

function DashboardLayoutContent() {
  useCurrentUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const location = useLocation();
  const user = useSelector((state: RootState) => state.auth.userData);
  const { theme } = useTheme();

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0");
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    const needsOnboarding =
      Boolean(user) &&
      user?.onboardingCompleted === false &&
      !user?.onboardingSkipped &&
      location.pathname !== "/dashboard/profile";
    setOnboardingOpen(needsOnboarding);
  }, [user?._id, user?.onboardingCompleted, user?.onboardingSkipped, location.pathname]);

  useEffect(() => {
    if (theme === "light") {
      document.body.classList.add("dashboard-light");
      document.documentElement.classList.remove("dark");
    } else {
      document.body.classList.remove("dashboard-light");
      document.documentElement.classList.add("dark");
    }
    return () => {
      document.body.classList.remove("dashboard-light");
      document.documentElement.classList.remove("dark");
    };
  }, [theme]);

  return (
    <div
      className={cn(
        "flex h-[100dvh] w-full flex-col overflow-hidden bg-background font-sans text-foreground transition-colors duration-150",
        theme === "light" ? "dashboard-light" : "dark"
      )}
    >
      <Toaster />

      {user && (
        <CompleteProfilePromptModal
          open={onboardingOpen}
          onOpenChange={setOnboardingOpen}
          user={user}
        />
      )}

      {/* Full-width top header (matches chimp-mail AdminContent shell) */}
      <DashboardHeader onMobileMenuOpen={() => setMobileOpen(true)} />

      {/* Main horizontal split: collapsible sidebar + independently scrollable main */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="hidden lg:flex h-full shrink-0">
          <DashboardSidebar
            isCollapsed={isCollapsed}
            onToggleCollapse={toggleCollapse}
          />
        </div>

        {mobileOpen && (
          <>
            <button
              type="button"
              aria-label="Close dashboard navigation"
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] lg:hidden"
            />
            <div className="fixed inset-y-0 left-0 z-50 lg:hidden">
              <DashboardSidebar mobile onClose={() => setMobileOpen(false)} />
            </div>
          </>
        )}

        <main className="relative flex-1 min-w-0 overflow-y-auto bg-background custom-scroll">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout() {
  return (
    <ThemeProvider>
      <UpgradeModalProvider>
        <TooltipProvider delayDuration={250}>
          <DashboardLayoutContent />
        </TooltipProvider>
      </UpgradeModalProvider>
    </ThemeProvider>
  );
}
