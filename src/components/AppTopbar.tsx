import { useState, useEffect } from "react";
import { Bell, ChevronDown, Sun, Moon, Sparkles } from "@/lib/icons";
import { useEmptyPreview } from "@/lib/empty-preview";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import neraLogo from "@/assets/nera-logo.png.asset.json";

import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Link } from "@tanstack/react-router";

import { useCurrentUser, useNotifications } from "@/lib/app-store";

export function AppTopbar() {
  const { notifications, unreadCount, markAllRead } = useNotifications();
  const { currentUser } = useCurrentUser();
  const initials = currentUser.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-header-border bg-header/80 px-5 text-header-foreground backdrop-blur-md">
      <SidebarTrigger className="text-foreground/80 hover:text-foreground" />
      <Link to="/" className="flex items-center gap-2" aria-label="Home">
        <span className="text-sm text-muted-foreground">By</span>
        <img src={neraLogo.url} alt="nera" className="h-4 w-auto" />
      </Link>

      <div className="ml-auto flex items-center gap-3">
        <Sheet onOpenChange={(o) => { if (o) markAllRead(); }}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rag-red px-1 text-[9px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rag-red" />
              )}
            </Button>
          </SheetTrigger>
          <SheetContent className="w-[420px] rounded-l-lg border-l border-border bg-drawer">
            <SheetHeader>
              <SheetTitle className="text-foreground">Notifications</SheetTitle>
            </SheetHeader>
            <div className="mt-4 space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className={`glass-card flex items-start gap-3 p-3 transition-opacity ${n.read ? "opacity-60" : ""}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rag-${n.tone}`} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-foreground">{n.title}</div>
                    <div className="text-[11px] text-muted-foreground">{n.time}</div>
                  </div>
                  {!n.read && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />}
                </div>
              ))}
              {notifications.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">All caught up</p>
              )}
            </div>
          </SheetContent>
        </Sheet>

        <EmptyStatesSwitcher />
        <ThemeToggle />
        <UserMenu initials={initials} name={currentUser.name} role={currentUser.role} />
      </div>
    </header>
  );
}

/** Toggle that swaps the current page for its empty state (same feel as the theme switch). */
function EmptyStatesSwitcher() {
  const { enabled, setEnabled } = useEmptyPreview();
  return (
    <button
      type="button"
      onClick={() => setEnabled(!enabled)}
      aria-pressed={enabled}
      aria-label="Preview empty state"
      title={enabled ? "Back to page content" : "Preview this page's empty state"}
      className={`flex h-9 items-center gap-1 rounded-full p-1 transition-colors ${
        enabled ? "bg-accent/25" : "bg-secondary/60"
      }`}
    >
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
          enabled ? "bg-accent text-accent-foreground" : "text-muted-foreground"
        }`}
      >
        <Sparkles className="h-4 w-4" />
      </span>
    </button>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return true;
    const stored = localStorage.getItem("ds02-theme");
    // default to dark mode (right side)
    return stored !== "light";
  });

  useEffect(() => {
    if (dark) {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem("ds02-theme", "dark");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
      localStorage.setItem("ds02-theme", "light");
    }
  }, [dark]);

  return (
    <div className="flex items-center gap-1 rounded-full bg-secondary/60 p-1">
      <button
        type="button"
        onClick={() => setDark(false)}
        aria-label="Light mode"
        aria-pressed={!dark}
        className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
          !dark ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Sun className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => setDark(true)}
        aria-label="Dark mode"
        aria-pressed={dark}
        className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
          dark ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Moon className="h-4 w-4" />
      </button>
    </div>
  );
}

function UserMenu({
  initials, name, role,
}: {
  initials: string;
  name: string;
  role: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-1.5 rounded-full pl-0.5 pr-1 text-foreground/80 hover:text-foreground">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-accent text-xs font-bold text-accent-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <ChevronDown className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="pb-1">
          <div className="text-sm text-foreground">{name}</div>
          <div className="text-[11px] font-normal text-muted-foreground">{role}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-sm">Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

