import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { SEED_VERSION, allSpends, seedData, type CostData, type SpendRow } from "@/lib/cost-data";

/*
 * Prototype store: demo data kept in localStorage so edits survive a reload.
 * The seed version marker only re-seeds when the demo data model changes
 * (v2 = PRD v2.0: budgets with category allocations, budget lines, trips, spare parts).
 */

const KEY = "cost-module-data";
const VERSION_KEY = "cost-module-seed-version";

/** `rows`: every actual spend record, manual and from linked trips / spare parts. */
type Ctx = { data: CostData; rows: SpendRow[]; /** The saved data was read (it is not available on the first render). */ loaded: boolean; update: (fn: (d: CostData) => CostData) => void };
const CostContext = createContext<Ctx | null>(null);

export function CostProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CostData>(seedData);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const version = Number(localStorage.getItem(VERSION_KEY));
      if (version === SEED_VERSION || version === 6) {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          // Data saved before drafts existed has no `drafts`.
          const saved = { drafts: [], ...JSON.parse(raw) } as CostData;
          // v6 → v7 keeps the saved data and adds the example draft once, when its year is free.
          if (version === 6) {
            const taken = new Set([...saved.budgets, ...saved.drafts].map((b) => b.year));
            saved.drafts = [...saved.drafts, ...seedData().drafts.filter((d) => !taken.has(d.year))];
            // Stored with the marker below: this effect can run twice, and the second run must find the upgraded data.
            localStorage.setItem(KEY, JSON.stringify(saved));
          }
          setData(saved);
        }
        localStorage.setItem(VERSION_KEY, String(SEED_VERSION));
      } else {
        // Old data goes first: it may lack fields the new model needs.
        localStorage.removeItem(KEY);
        localStorage.setItem(VERSION_KEY, String(SEED_VERSION));
      }
    } catch {
      /* storage blocked: keep the in-memory demo data */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* ignore */
    }
  }, [data, loaded]);

  const value = useMemo<Ctx>(() => ({ data, rows: allSpends(data), loaded, update: (fn) => setData((d) => fn(d)) }), [data, loaded]);
  return <CostContext.Provider value={value}>{children}</CostContext.Provider>;
}

export function useCost() {
  const ctx = useContext(CostContext);
  if (!ctx) throw new Error("useCost must be used inside <CostProvider>");
  return ctx;
}
