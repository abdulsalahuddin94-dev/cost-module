import { useState } from "react";
import { PageToolbar, EmptyRow, type DateRangeValue } from "@/components/ds/PageToolbar";
import {
  StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow,
} from "@/components/StyledTable";
import { TablePagination, usePagination } from "@/components/TablePagination";
import { RiyalSign } from "@/components/Riyal";
import { EmptyRegion } from "@/lib/empty-preview";
import { formatDateWithYear } from "@/lib/date-format";
import { formatAmount, partCost, type SparePart } from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { LinkedToCell } from "./LinkedToCell";
import { useLinking } from "./LinkedRecords";

const NO_DATES: DateRangeValue = { from: "", to: "" };

/** Spare parts sub-page (PRD 7): records received from another table; cost = price / unit × quantity. */
export function SparePartsTab() {
  const { data } = useCost();
  const [query, setQuery] = useState("");
  const [systems, setSystems] = useState<string[]>([]);
  const [reasons, setReasons] = useState<string[]>([]);
  const [dates, setDates] = useState<DateRangeValue>(NO_DATES);
  const [linked, setLinked] = useState("all");
  const { lineName, link, unlink, dialogs } = useLinking("parts");

  const q = query.trim().toLowerCase();
  const parts = data.parts
    .filter((p) =>
      (!q || [p.item, p.equipment, p.location].some((v) => v.toLowerCase().includes(q))) &&
      (systems.length === 0 || systems.includes(p.system)) &&
      (reasons.length === 0 || reasons.includes(p.reasoning)) &&
      (!dates.from || p.date >= dates.from) &&
      (!dates.to || p.date <= dates.to) &&
      (linked === "all" || (linked === "linked") === !!p.lineId))
    .sort((a, b) => b.date.localeCompare(a.date));
  const pager = usePagination(parts);
  const target = (p: SparePart) => ({ id: p.id, label: p.item, amount: partCost(p), date: p.date, lineId: p.lineId });

  return (
    <div>
      <PageToolbar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search by item, equipment or location"
        resultCount={parts.length}
        totalCount={data.parts.length}
        onReset={() => { setQuery(""); setSystems([]); setReasons([]); setDates(NO_DATES); setLinked("all"); }}
        filterGroups={[
          {
            key: "system", label: "System", mode: "multi", value: systems, onChange: setSystems,
            options: [...new Set(data.parts.map((p) => p.system))].sort().map((s) => ({ value: s, label: s })),
          },
          {
            key: "reasoning", label: "Reasoning", mode: "multi", value: reasons, onChange: setReasons, searchable: false,
            options: [...new Set(data.parts.map((p) => p.reasoning))].sort().map((r) => ({ value: r, label: r })),
          },
          { key: "dates", label: "Date", mode: "daterange", value: dates, onChange: setDates },
          {
            key: "linked", label: "Linked to", value: linked, onChange: setLinked,
            options: [{ value: "all", label: "All" }, { value: "linked", label: "Linked to a budget line" }, { value: "unlinked", label: "Not linked" }],
          },
        ]}
      />

      {data.parts.length === 0 ? (
        <EmptyRegion id="cost-parts" force>{null}</EmptyRegion>
      ) : (
        <EmptyRegion id="cost-parts">
          <StyledTable>
            <StyledTableHeader>
              <StyledTableHeaderRow>
                <StyledTableHead>Item</StyledTableHead>
                <StyledTableHead>Location</StyledTableHead>
                <StyledTableHead>System</StyledTableHead>
                <StyledTableHead>Date</StyledTableHead>
                <StyledTableHead>Equipment</StyledTableHead>
                <StyledTableHead>Reasoning</StyledTableHead>
                <StyledTableHead className="text-right">Price / unit (<RiyalSign />)</StyledTableHead>
                <StyledTableHead className="text-right">Quantity</StyledTableHead>
                <StyledTableHead className="text-right">Cost (<RiyalSign />)</StyledTableHead>
                <StyledTableHead className="w-56 text-center">Linked to</StyledTableHead>
              </StyledTableHeaderRow>
            </StyledTableHeader>
            <StyledTableBody>
              {parts.length === 0 ? <EmptyRow colSpan={10} /> : pager.pageItems.map((p) => (
                <StyledTableRow key={p.id} className="group">
                  <StyledTableCell className="whitespace-nowrap">{p.item}</StyledTableCell>
                  <StyledTableCell>{p.location}</StyledTableCell>
                  <StyledTableCell>{p.system}</StyledTableCell>
                  <StyledTableCell className="whitespace-nowrap">{formatDateWithYear(p.date)}</StyledTableCell>
                  <StyledTableCell>{p.equipment}</StyledTableCell>
                  <StyledTableCell className="max-w-56">
                    <span className="block truncate" title={p.reasoning}>{p.reasoning}</span>
                  </StyledTableCell>
                  <StyledTableCell className="num-mono text-right">{formatAmount(p.unitPrice)}</StyledTableCell>
                  <StyledTableCell className="num-mono text-right">{p.quantity}</StyledTableCell>
                  <StyledTableCell className="num-mono text-right text-foreground">{formatAmount(partCost(p))}</StyledTableCell>
                  <StyledTableCell className="text-center">
                    <LinkedToCell lineName={lineName(p.lineId)} onLink={() => link(target(p))} onUnlink={() => unlink(target(p))} />
                  </StyledTableCell>
                </StyledTableRow>
              ))}
            </StyledTableBody>
          </StyledTable>
          <TablePagination {...pager} itemLabel="spare parts" demoPages={0} className="mt-4" />
        </EmptyRegion>
      )}
      {dialogs}
    </div>
  );
}
