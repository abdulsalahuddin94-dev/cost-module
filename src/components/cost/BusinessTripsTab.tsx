import { useState } from "react";
import { PageToolbar, EmptyRow, type DateRangeValue } from "@/components/ds/PageToolbar";
import {
  StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow,
} from "@/components/StyledTable";
import { TablePagination, usePagination } from "@/components/TablePagination";
import { RiyalSign } from "@/components/Riyal";
import { EmptyRegion } from "@/lib/empty-preview";
import { formatDateWithYear } from "@/lib/date-format";
import { formatAmount, type BusinessTrip } from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { LinkedToCell } from "./LinkedToCell";
import { useLinking } from "./LinkedRecords";
import { TripDialog } from "./TripDialog";

const NO_DATES: DateRangeValue = { from: "", to: "" };

/** Business trips sub-page (PRD 6): trips received from another table; users link them to budget lines and edit the unlinked ones. */
export function BusinessTripsTab() {
  const { data } = useCost();
  const [query, setQuery] = useState("");
  const [classes, setClasses] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<string[]>([]);
  const [dates, setDates] = useState<DateRangeValue>(NO_DATES);
  const [linked, setLinked] = useState("all");
  const [editing, setEditing] = useState<BusinessTrip | null>(null);
  const { lineName, link, unlink, dialogs } = useLinking("trips");

  const q = query.trim().toLowerCase();
  const trips = data.trips
    .filter((t) =>
      (!q || [t.employee, t.ticketNo, t.destination, t.department].some((v) => v.toLowerCase().includes(q))) &&
      (classes.length === 0 || classes.includes(t.classification)) &&
      (destinations.length === 0 || destinations.includes(t.destination)) &&
      (!dates.from || t.start >= dates.from) &&
      (!dates.to || t.end <= dates.to) &&
      (linked === "all" || (linked === "linked") === !!t.lineId))
    .sort((a, b) => b.end.localeCompare(a.end));
  const pager = usePagination(trips);
  const target = (t: BusinessTrip) => ({ id: t.id, label: `${t.employee} ${t.ticketNo}`, amount: t.cost, date: t.end, lineId: t.lineId });

  return (
    <div>
      <PageToolbar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search by employee, ticket or destination"
        resultCount={trips.length}
        totalCount={data.trips.length}
        onReset={() => { setQuery(""); setClasses([]); setDestinations([]); setDates(NO_DATES); setLinked("all"); }}
        filterGroups={[
          {
            key: "classification", label: "Classification", mode: "multi", value: classes, onChange: setClasses,
            options: [...new Set(data.trips.map((t) => t.classification))].sort().map((c) => ({ value: c, label: c })),
          },
          {
            key: "destination", label: "Destination", mode: "multi", value: destinations, onChange: setDestinations, searchable: true,
            options: [...new Set(data.trips.map((t) => t.destination))].sort().map((d) => ({ value: d, label: d })),
          },
          { key: "dates", label: "Date", mode: "daterange", value: dates, onChange: setDates },
          {
            key: "linked", label: "Linked to", value: linked, onChange: setLinked,
            options: [{ value: "all", label: "All" }, { value: "linked", label: "Linked to a budget line" }, { value: "unlinked", label: "Not linked" }],
          },
        ]}
      />

      {data.trips.length === 0 ? (
        <EmptyRegion id="cost-trips" force>{null}</EmptyRegion>
      ) : (
        <EmptyRegion id="cost-trips">
          <StyledTable>
            <StyledTableHeader>
              <StyledTableHeaderRow>
                <StyledTableHead>Employee name</StyledTableHead>
                <StyledTableHead>Department</StyledTableHead>
                <StyledTableHead>Destination</StyledTableHead>
                <StyledTableHead>Start / end date</StyledTableHead>
                <StyledTableHead>Classification</StyledTableHead>
                <StyledTableHead>Ticket no.</StyledTableHead>
                <StyledTableHead className="text-right">Cost (<RiyalSign />)</StyledTableHead>
                <StyledTableHead className="w-56 text-center">Linked to</StyledTableHead>
              </StyledTableHeaderRow>
            </StyledTableHeader>
            <StyledTableBody>
              {trips.length === 0 ? <EmptyRow colSpan={8} /> : pager.pageItems.map((t) => (
                <StyledTableRow key={t.id} className="group">
                  <StyledTableCell className="whitespace-nowrap">{t.employee}</StyledTableCell>
                  <StyledTableCell>{t.department}</StyledTableCell>
                  <StyledTableCell>{t.destination}</StyledTableCell>
                  <StyledTableCell className="whitespace-nowrap">{formatDateWithYear(t.start)} – {formatDateWithYear(t.end)}</StyledTableCell>
                  <StyledTableCell>{t.classification}</StyledTableCell>
                  <StyledTableCell className="num-mono">{t.ticketNo}</StyledTableCell>
                  <StyledTableCell className="num-mono text-right text-foreground">{formatAmount(t.cost)}</StyledTableCell>
                  <StyledTableCell className="text-center">
                    <LinkedToCell lineName={lineName(t.lineId)} onLink={() => link(target(t))} onUnlink={() => unlink(target(t))} onEdit={() => setEditing(t)} />
                  </StyledTableCell>
                </StyledTableRow>
              ))}
            </StyledTableBody>
          </StyledTable>
          <TablePagination {...pager} itemLabel="business trips" demoPages={0} className="mt-4" />
        </EmptyRegion>
      )}
      {dialogs}
      <TripDialog trip={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
