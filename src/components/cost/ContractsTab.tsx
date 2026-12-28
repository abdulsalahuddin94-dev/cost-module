import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CollapseAllToggle } from "@/components/CollapseAllToggle";
import { PageToolbar, EmptyRow, type DateRangeValue } from "@/components/ds/PageToolbar";
import {
  StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow,
} from "@/components/StyledTable";
import { TablePagination, usePagination } from "@/components/TablePagination";
import { RiyalSign } from "@/components/Riyal";
import { EmptyRegion } from "@/lib/empty-preview";
import { ChevronDown, ChevronUp } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { formatDateWithYear } from "@/lib/date-format";
import { contractSpend, formatAmount, type Contract } from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { LinkedToCell } from "./LinkedToCell";
import { useLinking } from "./LinkedRecords";

const COLS = 7;
const ITEM_GRID = "grid-cols-3 gap-x-4";
const NO_DATES: DateRangeValue = { from: "", to: "" };

/** Contracts sub-page (PRD 7A): contracts received from CLM with their actual spend items; users only link them to budget lines. */
export function ContractsTab() {
  const { data } = useCost();
  const [query, setQuery] = useState("");
  const [types, setTypes] = useState<string[]>([]);
  const [dates, setDates] = useState<DateRangeValue>(NO_DATES);
  const [linked, setLinked] = useState("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { lineName, link, unlink, dialogs } = useLinking("contracts");

  const q = query.trim().toLowerCase();
  const contracts = data.contracts
    .filter((c) =>
      (!q || c.name.toLowerCase().includes(q)) &&
      (types.length === 0 || types.includes(c.type)) &&
      (!dates.from || c.start >= dates.from) &&
      (!dates.to || c.end <= dates.to) &&
      (linked === "all" || (linked === "linked") === !!c.lineId))
    .sort((a, b) => b.start.localeCompare(a.start));
  const pager = usePagination(contracts);
  const target = (c: Contract) => ({ id: c.id, label: c.name, amount: contractSpend(c), date: c.start, lineId: c.lineId });

  const expandableIds = pager.pageItems.filter((c) => c.items.length > 0).map((c) => c.id);
  const anyExpanded = expandableIds.some((id) => expanded[id]);
  const setAll = (open: boolean) => setExpanded(Object.fromEntries(expandableIds.map((id) => [id, open])));

  function renderContract(c: Contract): React.ReactNode[] {
    const expandable = c.items.length > 0;
    const open = expandable && (expanded[c.id] ?? false);
    const toggle = () => setExpanded((e) => ({ ...e, [c.id]: !open }));
    const out: React.ReactNode[] = [
      <StyledTableRow
        key={c.id}
        className={cn("group", expandable && "cursor-pointer")}
        data-state={open ? "selected" : undefined}
        onClick={expandable ? toggle : undefined}
      >
        <StyledTableCell onClick={(e) => e.stopPropagation()}>
          {expandable && (
            <Button
              type="button" variant="ghost" size="icon"
              aria-label={open ? "Collapse" : "Expand"}
              aria-expanded={open}
              // Keeps focus off the arrow on click: a focused row shows its actions instead of the linked line.
              onMouseDown={(e) => e.preventDefault()}
              onClick={toggle}
              className="h-7 w-7 rounded-md text-muted-foreground hover:bg-transparent hover:text-muted-foreground"
            >
              {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          )}
        </StyledTableCell>
        <StyledTableCell className="max-w-64">
          <span className="block truncate text-foreground" title={c.name}>{c.name}</span>
        </StyledTableCell>
        <StyledTableCell>{c.type}</StyledTableCell>
        <StyledTableCell className="whitespace-nowrap">{formatDateWithYear(c.start)} – {formatDateWithYear(c.end)}</StyledTableCell>
        <StyledTableCell className="num-mono text-right text-foreground">{formatAmount(c.budget)}</StyledTableCell>
        <StyledTableCell className="whitespace-nowrap pl-10">{formatDateWithYear(c.approvalDate)}</StyledTableCell>
        <StyledTableCell className="text-center" onClick={(e) => e.stopPropagation()}>
          <LinkedToCell lineName={lineName(c.lineId)} onLink={() => link(target(c))} onUnlink={() => unlink(target(c))} />
        </StyledTableCell>
      </StyledTableRow>,
    ];
    if (!open) return out;
    out.push(
      <StyledTableRow key={`${c.id}-items`} className="border-0 bg-transparent hover:bg-transparent [&>td]:!bg-transparent hover:[&>td]:!bg-transparent">
        <StyledTableCell colSpan={COLS} className="px-0 pb-3 pt-1">
          <div className="ml-8 border-l border-border pl-3">
            <div className="overflow-hidden rounded-lg bg-table-header-bg">
              <div className={cn("grid items-center px-5 py-3 text-sm font-normal text-table-header-fg", ITEM_GRID)}>
                <span>Name of actual spend</span>
                <span className="text-center">Received date</span>
                <span className="text-right">Cost (<RiyalSign />)</span>
              </div>
              {[...c.items].sort((a, b) => a.receivedDate.localeCompare(b.receivedDate)).map((i) => (
                <div key={i.id} className={cn("grid items-center border-t border-border px-5 py-3 text-sm text-foreground transition-colors hover:bg-table-row-hover", ITEM_GRID)}>
                  <span className="truncate" title={i.name}>{i.name}</span>
                  <span className="text-center">{formatDateWithYear(i.receivedDate)}</span>
                  <span className="num-mono text-right">{formatAmount(i.cost)}</span>
                </div>
              ))}
            </div>
          </div>
        </StyledTableCell>
      </StyledTableRow>,
    );
    return out;
  }

  return (
    <div>
      <PageToolbar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search by contract name"
        filterGroups={[
          {
            key: "contractType", label: "Type", mode: "multi", value: types, onChange: setTypes,
            options: [...new Set(data.contracts.map((c) => c.type))].sort().map((t) => ({ value: t, label: t })),
          },
          { key: "dates", label: "Date", mode: "daterange", value: dates, onChange: setDates },
          {
            key: "linked", label: "Linked to", value: linked, onChange: setLinked,
            options: [{ value: "all", label: "All" }, { value: "linked", label: "Linked to a budget line" }, { value: "unlinked", label: "Not linked" }],
          },
        ]}
      />

      {data.contracts.length === 0 ? (
        <EmptyRegion id="cost-contracts" force>{null}</EmptyRegion>
      ) : (
        <EmptyRegion id="cost-contracts">
          <StyledTable>
            <StyledTableHeader>
              <StyledTableHeaderRow>
                <StyledTableHead className="w-8">
                  <CollapseAllToggle
                    anyExpanded={anyExpanded}
                    disabled={expandableIds.length === 0}
                    onCollapseAll={() => setAll(false)}
                    onExpandAll={() => setAll(true)}
                  />
                </StyledTableHead>
                <StyledTableHead>Contract name</StyledTableHead>
                <StyledTableHead>Type</StyledTableHead>
                <StyledTableHead>Start / end date</StyledTableHead>
                <StyledTableHead className="text-right">Contract budget (<RiyalSign />)</StyledTableHead>
                <StyledTableHead className="pl-10">Approval date</StyledTableHead>
                <StyledTableHead className="w-56 text-center">Linked to</StyledTableHead>
              </StyledTableHeaderRow>
            </StyledTableHeader>
            <StyledTableBody>
              {contracts.length === 0 ? <EmptyRow colSpan={COLS} /> : pager.pageItems.flatMap(renderContract)}
            </StyledTableBody>
          </StyledTable>
          <TablePagination {...pager} itemLabel="contracts" demoPages={0} className="mt-4" />
        </EmptyRegion>
      )}
      {dialogs}
    </div>
  );
}
