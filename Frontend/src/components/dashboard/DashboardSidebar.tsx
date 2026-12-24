import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  UserRound,
  Settings,
  Users,
  History,
  Mail,
  X,
  LucideIcon,
  Workflow,
  Inbox,
  PencilLine,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useInboundStats } from "../../hooks/useInbound";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../ui/tooltip";
import { BrandLogo } from "../common/BrandLogo";
import { cn } from "../../lib/utils";

interface NavChild {
  label: string;
  to: string;
  tab: string;
}

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  hasUnreadBadge?: boolean;
  children?: NavChild[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, end: true },
    ],
  },
  {
    title: "Outreach",
    items: [
      { label: "Email Accounts", to: "/dashboard/mailboxes", icon: Mail },
      { label: "Contacts", to: "/dashboard/leads", icon: Users },
      { label: "Campaigns", to: "/dashboard/sequences", icon: Workflow },
      {
        label: "Inbox & Replies",
        to: "/dashboard/inbox",
        icon: Inbox,
        hasUnreadBadge: true,
      },
    ],
  },
  {
    title: "Library",
    items: [
      { label: "Bulk History", to: "/dashboard/batches", icon: History },
    ],
  },
  {
    title: "Workspace",
    items: [
      { label: "Profile", to: "/dashboard/profile", icon: UserRound },
      {
        label: "Settings",
        to: "/dashboard/settings",
        icon: Settings,
        children: [
          { label: "Account Profile", to: "/dashboard/settings?tab=profile", tab: "profile" },
          { label: "Preferences", to: "/dashboard/settings?tab=preferences", tab: "preferences" },
          { label: "Security", to: "/dashboard/settings?tab=security", tab: "security" },
          { label: "Plans & Billing", to: "/dashboard/settings?tab=billing", tab: "billing" },
        ],
      },
    ],
  },
];

interface DashboardSidebarProps {
  mobile?: boolean;
  onClose?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export default function DashboardSidebar({
  mobile = false,
  onClose,
  isCollapsed = false,
  onToggleCollapse,
}: DashboardSidebarProps) {
  const location = useLocation();
  const { data: inboundStats } = useInboundStats();
  const unreadCount = inboundStats?.unreadCount ?? 0;

  const isSettingsRoute = location.pathname.startsWith("/dashboard/settings");
  const activeSettingsTab =
    new URLSearchParams(location.search).get("tab") || "profile";
  const [settingsExpanded, setSettingsExpanded] = useState(true);

  useEffect(() => {
    if (isSettingsRoute) {
      setSettingsExpanded(true);
    }
  }, [isSettingsRoute]);

  const collapsed = mobile ? false : isCollapsed;

  return (
    <aside
      className={cn(
        "relative flex h-full shrink-0 flex-col border-r border-border bg-card text-foreground",
        "transition-[width] duration-200 ease-in-out overflow-hidden",
        collapsed ? "w-16" : "w-60",
        mobile && "w-64 shadow-elev-3"
      )}
    >
      {/* Mobile drawer top bar */}
      {mobile && (
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
          <NavLink to="/dashboard" onClick={onClose} className="flex items-center">
            <BrandLogo size="sm" />
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Create action row — clean calm style matching Chimp Mail sidebar */}
      <div className="flex h-[50px] shrink-0 items-center border-b border-border px-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <NavLink
              to="/generate-email"
              onClick={onClose}
              className={cn(
                "group flex h-9 w-full items-center gap-3 rounded-md px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                collapsed && "justify-center px-0"
              )}
            >
              <PencilLine className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-brand" />
              {!collapsed && <span className="truncate">Generate Email</span>}
            </NavLink>
          </TooltipTrigger>
          {collapsed && (
            <TooltipContent side="right" className="text-xs">
              Generate Email
            </TooltipContent>
          )}
        </Tooltip>
      </div>

      {/* Main navigation — compact vertical rhythm so all items + Settings sub-options stay visible */}
      <nav className="flex-1 min-h-0 overflow-y-auto px-2 py-2 pb-4">
        <div className="space-y-2">
          {navSections.map((section, idx) => (
            <div
              key={section.title}
              className={cn(
                "space-y-0.5",
                idx !== 0 && !collapsed && "pt-2 border-t border-border/60"
              )}
            >
              {!collapsed && (
                <p className="px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {section.title}
                </p>
              )}

              {section.items.map((item) => {
                const Icon = item.icon;
                const hasChildren = Boolean(item.children?.length);

                if (hasChildren) {
                  if (collapsed) {
                    return (
                      <Tooltip key={item.to}>
                        <TooltipTrigger asChild>
                          <NavLink
                            to={item.to}
                            onClick={() => {
                              setSettingsExpanded(true);
                              onClose?.();
                            }}
                            className={cn(
                              "group flex h-[32px] w-full items-center justify-center rounded-md px-0 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                              isSettingsRoute
                                ? "bg-accent text-foreground font-semibold"
                                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                            )}
                          >
                            <Icon
                              className={cn(
                                "h-4 w-4 shrink-0 transition-colors",
                                isSettingsRoute
                                  ? "text-brand"
                                  : "text-muted-foreground group-hover:text-foreground"
                              )}
                            />
                          </NavLink>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="text-xs">
                          {item.label}
                        </TooltipContent>
                      </Tooltip>
                    );
                  }

                  const parentRow = (
                    <div
                      className={cn(
                        "group flex h-[32px] items-center gap-2 rounded-md px-2.5 text-[13px] font-medium transition-colors",
                        isSettingsRoute
                          ? "bg-accent/70 text-foreground font-semibold"
                          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                      )}
                    >
                      <NavLink
                        to={item.to}
                        onClick={() => {
                          setSettingsExpanded(true);
                          onClose?.();
                        }}
                        className="flex min-w-0 flex-1 items-center gap-3"
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            isSettingsRoute
                              ? "text-brand"
                              : "text-muted-foreground group-hover:text-foreground"
                          )}
                        />
                        <span className="truncate py-1 leading-none">{item.label}</span>
                      </NavLink>
                      <button
                        type="button"
                        aria-expanded={settingsExpanded}
                        aria-label={settingsExpanded ? "Collapse settings menu" : "Expand settings menu"}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSettingsExpanded((v) => !v);
                        }}
                        className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:bg-border/60 hover:text-foreground"
                      >
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 transition-transform duration-200",
                            settingsExpanded && "rotate-180"
                          )}
                        />
                      </button>
                    </div>
                  );

                  return (
                    <div key={item.to} className="w-full">
                      {parentRow}

                      {settingsExpanded && item.children && (
                        <div className="mt-0.5 space-y-0.5 border-l border-border ml-4 pl-2.5 pb-0.5">
                          {item.children.map((child) => {
                            const isChildActive =
                              isSettingsRoute && activeSettingsTab === child.tab;
                            return (
                              <NavLink
                                key={child.to}
                                to={child.to}
                                onClick={onClose}
                                className={cn(
                                  "flex h-[26px] items-center rounded-md px-2 text-[13px] transition-colors",
                                  isChildActive
                                    ? "bg-accent font-semibold text-foreground"
                                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                                )}
                              >
                                {child.label}
                              </NavLink>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                const linkEl = (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        "group flex h-[32px] items-center rounded-md text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                        collapsed ? "w-full justify-center px-0" : "gap-3 px-2.5",
                        isActive
                          ? "bg-accent text-foreground font-semibold"
                          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="relative flex shrink-0 items-center justify-center">
                          <Icon
                            className={cn(
                              "h-4 w-4 transition-colors",
                              isActive
                                ? "text-brand"
                                : "text-muted-foreground group-hover:text-foreground"
                            )}
                          />
                          {collapsed && item.hasUnreadBadge && unreadCount > 0 && (
                            <span className="absolute -right-1.5 -top-1.5 h-2 w-2 rounded-full bg-brand" />
                          )}
                        </span>
                        {!collapsed && (
                          <span className="flex-1 truncate py-1 leading-none">
                            {item.label}
                          </span>
                        )}
                        {!collapsed && item.hasUnreadBadge && unreadCount > 0 && (
                          <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand/10 px-1.5 font-mono text-[11px] font-semibold text-brand tabular-nums">
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );

                if (collapsed) {
                  return (
                    <Tooltip key={item.to}>
                      <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                      <TooltipContent side="right" className="text-xs">
                        {item.label}
                      </TooltipContent>
                    </Tooltip>
                  );
                }

                return linkEl;
              })}
            </div>
          ))}
        </div>
      </nav>

      {/* Bottom collapse toggle (desktop only, matches chimp-mail AdminSidebar) */}
      {!mobile && onToggleCollapse && (
        <div
          className={cn(
            "flex h-11 shrink-0 items-center border-t border-border px-2.5",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          {!collapsed && (
            <span className="text-[11px] text-muted-foreground truncate">
              Collapse navigation
            </span>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="text-xs">
              {collapsed ? "Expand sidebar" : "Collapse sidebar"}
            </TooltipContent>
          </Tooltip>
        </div>
      )}
    </aside>
  );
}
