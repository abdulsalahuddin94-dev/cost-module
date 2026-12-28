import { useEffect, useState } from "react";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RiyalSign } from "@/components/Riyal";
import { TRIP_CLASSIFICATIONS, type BusinessTrip } from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { toast } from "@/lib/toast";
import { AmountInput } from "./AmountInput";

type Errors = Partial<Record<"classification" | "ticketNo" | "cost", string>>;

/** Edit business trip popup (PRD 6): classification, ticket no. and cost only, while the trip is not linked. */
export function TripDialog({ trip, onClose }: { trip: BusinessTrip | null; onClose: () => void }) {
  const { update } = useCost();
  const [classification, setClassification] = useState("");
  const [ticketNo, setTicketNo] = useState("");
  const [cost, setCost] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!trip) return;
    setClassification(trip.classification);
    setTicketNo(trip.ticketNo);
    setCost(String(trip.cost));
    setErrors({});
  }, [trip]);

  const clear = (k: keyof Errors) => setErrors((x) => ({ ...x, [k]: undefined }));

  function save() {
    if (!trip) return;
    const next: Errors = {};
    if (!classification) next.classification = "Select the classification";
    if (!ticketNo.trim()) next.ticketNo = "Enter the ticket no.";
    if (!cost) next.cost = "Enter the cost";
    else if (!(Number(cost) > 0)) next.cost = "Enter a cost greater than 0";
    setErrors(next);
    if (Object.keys(next).length) return;

    const changes = { classification, ticketNo: ticketNo.trim(), cost: Number(cost) };
    update((d) => ({ ...d, trips: d.trips.map((t) => (t.id === trip.id && !t.lineId ? { ...t, ...changes } : t)) }));
    toast.done("Business trip", "updated");
    onClose();
  }

  return (
    <FormDialog open={!!trip} onOpenChange={(o) => !o && onClose()} title="Edit business trip" submitLabel="Save" onSubmit={save}>
      <Field label="Classification" error={errors.classification}>
        <Select value={classification} onValueChange={(v) => { setClassification(v); clear("classification"); }}>
          <SelectTrigger aria-label="Classification" aria-invalid={!!errors.classification || undefined}>
            <SelectValue placeholder="Select classification" />
          </SelectTrigger>
          <SelectContent>
            {TRIP_CLASSIFICATIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Ticket no." htmlFor="trip-ticket" error={errors.ticketNo}>
        <Input id="trip-ticket" value={ticketNo} onChange={(e) => { setTicketNo(e.target.value); clear("ticketNo"); }} placeholder="Enter ticket no." />
      </Field>
      <Field label={<>Cost (<RiyalSign />)</>} htmlFor="trip-cost" error={errors.cost}>
        <AmountInput
          id="trip-cost"
          value={cost}
          onChange={(v) => { setCost(v); clear("cost"); }}
          onInvalidChar={() => setErrors((x) => ({ ...x, cost: "Use English numerals only" }))}
          placeholder="Enter cost"
        />
      </Field>
    </FormDialog>
  );
}
