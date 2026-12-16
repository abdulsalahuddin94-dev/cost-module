import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Unlink } from "@/lib/icons";
import { toast } from "@/lib/toast";
import { yearOf } from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { LinkLineDialog } from "./LinkLineDialog";

export type LinkTarget = { id: string; label: string; amount: number; date: string; lineId: string | null };

/**
 * Link / edit link / unlink flow shared by Business trips and Spare parts (PRD 6.4–6.6, 7.4–7.6).
 * The link lives on the trip or spare part, so Cost management always reflects it (BR-32).
 */
export function useLinking(kind: "trips" | "parts") {
  const { data, update } = useCost();
  const [linking, setLinking] = useState<LinkTarget | null>(null);
  const [unlinking, setUnlinking] = useState<LinkTarget | null>(null);
  const entity = kind === "trips" ? "Business trip" : "Spare part";

  function setLine(id: string, lineId: string | null) {
    update((d) => (kind === "trips"
      ? { ...d, trips: d.trips.map((t) => (t.id === id ? { ...t, lineId } : t)) }
      : { ...d, parts: d.parts.map((p) => (p.id === id ? { ...p, lineId } : p)) }));
  }

  const lineName = (lineId: string | null) => data.lines.find((l) => l.id === lineId)?.name ?? null;

  const dialogs = (
    <>
      <LinkLineDialog
        open={!!linking}
        recordId={linking?.id ?? ""}
        recordLabel={linking?.label ?? ""}
        amount={linking?.amount ?? 0}
        year={linking ? yearOf(linking.date) : 0}
        currentLineId={linking?.lineId ?? null}
        onClose={() => setLinking(null)}
        onSave={(lineId) => {
          if (!linking) return;
          setLine(linking.id, lineId);
          toast.done(entity, linking.lineId ? "link updated" : "linked");
          setLinking(null);
        }}
      />
      <ConfirmDialog
        open={!!unlinking}
        onOpenChange={(o) => !o && setUnlinking(null)}
        tone="warning"
        icon={Unlink}
        title={`Unlink "${unlinking?.label}"?`}
        description={`Its cost is removed from the actual spend of "${lineName(unlinking?.lineId ?? null)}". The record stays here.`}
        confirmLabel="Unlink"
        onConfirm={() => {
          if (!unlinking) return;
          setLine(unlinking.id, null);
          toast.done(entity, "unlinked");
          setUnlinking(null);
        }}
      />
    </>
  );

  return { lineName, link: setLinking, unlink: setUnlinking, dialogs };
}
