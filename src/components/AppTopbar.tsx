import { useState, useEffect } from "react";
import { LogOut, Sun, Moon } from "@/lib/icons";
import { useEmptyPreview } from "@/lib/empty-preview";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCurrentUser } from "@/lib/app-store";

const TAGLINES = [
  "Skilled Teams. Seamless Planning.",
  "Certified Staff. Confident Operations.",
  "Smart Rosters. Ready Workforce.",
];

/** Square topbar tile (Syntro `nav-icon`: 48px, 20% radius, soft shadow). */
const tile = "flex h-12 w-12 shrink-0 items-center justify-center rounded-[20%] bg-header-icon text-header-icon-foreground shadow-sm transition-colors hover:text-foreground";

/** Top bar copied from PPMS (Project details): menu tile, greeting with typing taglines, UTC clock, theme tile, user tile. */
export function AppTopbar() {
  const { currentUser } = useCurrentUser();
  const initials = currentUser.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-25 items-center gap-6 border-b border-header-border bg-header px-7 text-header-foreground">
      <SidebarTrigger className={tile} />
      <div className="min-w-0">
        <h2 className="truncate text-2xl font-bold leading-tight">SYNTRO, COST!</h2>
        <Typewriter lines={TAGLINES} />
      </div>

      <div className="ml-auto flex items-center gap-4">
        <UtcClock />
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
    <div className="mr-7 hidden w-20 text-center sm:block">
      <div className="num-mono text-base font-bold leading-tight">{iso.slice(11, 19)}</div>
      <div className="mt-1 text-sm text-muted-foreground">{iso.slice(0, 10)}</div>
    </div>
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
      {dark ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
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
  const { enabled, setEnabled } = useEmptyPreview();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="User menu" className={`${tile} text-base text-foreground`}>
          {initials}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center gap-3 px-3 py-2">
          <span className="text-base text-foreground">{initials}</span>
          <div className="min-w-0">
            <div className="truncate text-sm text-foreground">{name}</div>
            <div className="truncate text-xs text-muted-foreground">{role}</div>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem className="text-sm" checked={enabled} onCheckedChange={(v) => setEnabled(Boolean(v))}>
          Preview empty states
        </DropdownMenuCheckboxItem>
        <DropdownMenuItem className="gap-2 text-sm text-rag-red focus:text-rag-red">
          <LogOut className="h-4 w-4" />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
