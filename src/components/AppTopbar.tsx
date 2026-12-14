import { useState, useEffect } from "react";
import { Bell, Sun, Moon, Sparkles } from "@/lib/icons";
import { useEmptyPreview } from "@/lib/empty-preview";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";

import { useCurrentUser, useNotifications } from "@/lib/app-store";

const TAGLINES = [
  "Skilled Teams. Seamless Planning.",
  "Certified Staff. Confident Operations.",
  "Smart Rosters. Ready Workforce.",
];

/** Square topbar tile (Syntro `nav-icon`). */
const tile = "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-header-icon text-header-icon-foreground shadow-sm transition-colors hover:text-foreground";

export function AppTopbar() {
  const { notifications, unreadCount, markAllRead } = useNotifications();
  const { currentUser } = useCurrentUser();
  const initials = currentUser.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-24 items-center gap-4 border-b border-header-border bg-header px-7 text-header-foreground">
      <SidebarTrigger className={tile} />
      <div className="min-w-0">
        <h2 className="truncate text-2xl font-bold leading-tight">SYNTRO, COST!</h2>
        <Typewriter lines={TAGLINES} />
      </div>

      <div className="ml-auto flex items-center gap-4">
        <UtcClock />
        <Sheet onOpenChange={(o) => { if (o) markAllRead(); }}>
          <SheetTrigger asChild>
            <button type="button" aria-label="Notifications" className={`${tile} relative`}>
              <Bell className="h-5 w-5" />
              {unreadCount > 0 ? (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rag-red px-1 text-[9px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : (
                <span className="absolute right-3 top-3 h-1.5 w-1.5 rounded-full bg-rag-red" />
              )}
            </button>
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

/** Types each tagline, waits, erases it, then moves to the next (Syntro greeting subtitle). */
function Typewriter({ lines }: { lines: string[] }) {
  const [text, setText] = useState("");
  useEffect(() => {
    let line = 0, chars = 0, erasing = false;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const full = lines[line];
      if (!erasing) {
        chars++;
        setText(full.slice(0, chars));
        if (chars === full.length) { erasing = true; timer = setTimeout(step, 2000); return; }
        timer = setTimeout(step, 100);
      } else {
        chars--;
        setText(full.slice(0, chars));
        if (chars === 0) { erasing = false; line = (line + 1) % lines.length; timer = setTimeout(step, 400); return; }
        timer = setTimeout(step, 40);
      }
    };
    timer = setTimeout(step, 400);
    return () => clearTimeout(timer);
  }, [lines]);
  return <p className="h-5 truncate text-sm text-muted-foreground">{text}</p>;
}

/** UTC time and date, rendered after mount so server and client markup match. */
function UtcClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!now) return <div className="w-20" />;
  const iso = now.toISOString();
  return (
    <div className="hidden w-20 text-center sm:block">
      <div className="num-mono text-lg font-bold leading-tight">{iso.slice(11, 19)}</div>
      <div className="mt-1 text-sm text-muted-foreground">{iso.slice(0, 10)}</div>
    </div>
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
      className={enabled ? `${tile} !bg-accent !text-accent-foreground` : tile}
    >
      <Sparkles className="h-5 w-5" />
    </button>
  );
}

function ThemeToggle() {
  // Read the stored theme after mount so server and client render the same button.
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => { setDark(localStorage.getItem("ds02-theme") !== "light"); }, []);
  useEffect(() => {
    if (dark === null) return;
    const theme = dark ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ds02-theme", theme);
  }, [dark]);

  return (
    <button
      type="button"
      onClick={() => setDark(!dark)}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      className={tile}
    >
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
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
        <button type="button" aria-label="User menu" className={`${tile} text-sm font-medium`}>
          {initials}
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

