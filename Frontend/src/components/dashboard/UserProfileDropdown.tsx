import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  UserRound,
  Settings,
  CreditCard,
  LogOut,
  ChevronDown,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { RootState } from "../../context/store";
import { useLogout } from "../../helpers/tokenValidation";

export function UserProfileDropdown() {
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state.auth.userData);
  const logoutUser = useLogout();

  const initial = (user?.username || user?.email || "U").charAt(0).toUpperCase();
  const planLabel = user?.planName || "Free";

  const handleLogout = async () => {
    await logoutUser({
      title: "Logged out",
      message: "You have been logged out successfully.",
      variant: "default",
      redirectTo: "/",
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open account menu"
          className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-card pl-1 pr-2 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] bg-brand/10 text-[11px] font-semibold text-brand">
            {initial}
          </span>
          <span className="hidden max-w-[110px] truncate lg:inline">
            {user?.username || "Account"}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground hidden sm:inline" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-72 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-elev-2"
      >
        <DropdownMenuLabel className="px-2.5 py-2 font-normal">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand/10 text-xs font-semibold text-brand">
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {user?.username || "User"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user?.email || "No email"}
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-2 rounded-md bg-muted/30 px-2.5 py-1.5 text-[11px]">
            <span className="text-muted-foreground">Current plan</span>
            <span className="font-mono font-medium text-foreground">
              {planLabel}
            </span>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="my-1 bg-border" />

        <DropdownMenuItem
          onClick={() => navigate("/dashboard/profile")}
          className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground focus:bg-accent"
        >
          <UserRound className="h-4 w-4 text-muted-foreground" />
          Profile & Sender Setup
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => navigate("/dashboard/settings?tab=billing")}
          className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground focus:bg-accent"
        >
          <CreditCard className="h-4 w-4 text-muted-foreground" />
          Plans & Billing
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => navigate("/dashboard/settings")}
          className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground focus:bg-accent"
        >
          <Settings className="h-4 w-4 text-muted-foreground" />
          Settings
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1 bg-border" />

        <DropdownMenuItem
          onClick={handleLogout}
          className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-sm text-destructive focus:bg-destructive/10 focus:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
