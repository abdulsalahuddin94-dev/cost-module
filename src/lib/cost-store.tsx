import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { SEED_VERSION, seedData, type CostData } from "@/lib/cost-data";

/*
 * Prototype store: demo data kept in localStorage so edits survive a reload.
 * The seed version marker only re-seeds when the demo data model changes.
 */

const KEY = "cost-module-data";
const VERSION_KEY = "cost-module-seed-version";

type Ctx = { data: CostData; update: (fn: (d: CostData) => CostData) => void };
const CostContext = createContext<Ctx | null>(null);

export function CostProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CostData>(seedData);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      if (Number(localStorage.getItem(VERSION_KEY)) === SEED_VERSION) {
        const raw = localStorage.getItem(KEY);
        if (raw) setData(JSON.parse(raw) as CostData);
      } else {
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

  const value = useMemo<Ctx>(() => ({ data, update: (fn) => setData((d) => fn(d)) }), [data]);
  return <CostContext.Provider value={value}>{children}</CostContext.Provider>;
}

export function useCost() {
  const ctx = useContext(CostContext);
  if (!ctx) throw new Error("useCost must be used inside <CostProvider>");
  return ctx;
}
