import { useState, useEffect } from "react";
import { Sun, Moon } from "@/lib/icons";
import { useEmptyPreview } from "@/lib/empty-preview";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCurrentUser } from "@/lib/app-store";

/** Square topbar tile (Syntro `nav-icon`). */
const tile = "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-header-icon text-header-icon-foreground shadow-sm transition-colors hover:text-foreground";

/** Top bar: only the Light / Dark toggle and the signed-in user (Salma, 2026-12-14). */
export function AppTopbar() {
  const { currentUser } = useCurrentUser();
  const initials = currentUser.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-24 items-center justify-end gap-4 border-b border-header-border bg-header px-7 text-header-foreground">
      <ThemeToggle />
      <UserMenu initials={initials} name={currentUser.name} role={currentUser.role} />
    </header>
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
  const { enabled, setEnabled } = useEmptyPreview();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="User menu" className="flex items-center gap-3 rounded-xl text-left">
          <span className={`${tile} text-sm font-medium`}>{initials}</span>
          <span className="hidden min-w-0 sm:block">
            <span className="block truncate text-sm font-semibold text-foreground">{name}</span>
            <span className="block truncate text-xs text-muted-foreground">{role}</span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="pb-1">
          <div className="text-sm text-foreground">{name}</div>
          <div className="text-xs font-normal text-muted-foreground">{role}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem className="text-sm" checked={enabled} onCheckedChange={(v) => setEnabled(Boolean(v))}>
          Preview empty states
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-sm">Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
