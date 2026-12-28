import { Button } from "@/components/ui/button";
import { TableRowActions } from "@/components/TableRowActions";
import { EditAction, LinkLine, Unlink } from "@/lib/icons";
import { RowIconAction } from "./RowIconAction";

/**
 * "Linked to" cell of Business trips and Spare parts (PRD 6.4–6.5, 7.4–7.5): a "Budget line"
 * button until linked, then the line name; on row hover, unlink only (no edit).
 * `onEdit` (Business trips) adds an Edit action on hover, only while the record is not linked.
 */
export function LinkedToCell({
  lineName, onLink, onUnlink, onEdit,
}: { lineName: string | null; onLink: () => void; onUnlink: () => void; onEdit?: () => void }) {
  if (!lineName) {
    return (
      <div className="relative flex h-9 items-center justify-center">
        <Button variant="outline" size="sm" onClick={onLink}>
          <LinkLine className="h-4 w-4" />
          Budget line
        </Button>
        {onEdit && (
          <div className="absolute right-0 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
            <RowIconAction label="Edit" onClick={onEdit} icon={<EditAction size={16} />} />
          </div>
        )}
      </div>
    );
  }
  return (
    <TableRowActions
      statusNode={
        <span className="inline-flex max-w-48 items-center gap-1.5 truncate rounded bg-accent/15 px-2 py-1 text-xs text-foreground" title={lineName}>
          <LinkLine className="h-3.5 w-3.5 shrink-0 text-accent" />
          <span className="truncate">{lineName}</span>
        </span>
      }
      extraActions={<RowIconAction label="Unlink" onClick={onUnlink} icon={<Unlink className="h-4 w-4" />} />}
      className="justify-start"
    />
  );
}
