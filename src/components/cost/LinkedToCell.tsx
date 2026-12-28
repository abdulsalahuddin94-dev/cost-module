import { TableRowActions } from "@/components/TableRowActions";
import { EditAction, LinkLine, Unlink } from "@/lib/icons";
import { RowIconAction } from "./RowIconAction";

/**
 * "Linked to" cell of Business trips, Spare parts and Contracts (PRD 6.4–6.5, 7.4–7.5, 7A): "Not linked" or the
 * line name at rest; on row hover the round actions replace it: Link (and Edit when `onEdit` is
 * given) while not linked, Unlink only once linked.
 */
export function LinkedToCell({
  lineName, onLink, onUnlink, onEdit,
}: { lineName: string | null; onLink: () => void; onUnlink: () => void; onEdit?: () => void }) {
  if (!lineName) {
    return (
      <TableRowActions
        statusNode={<span className="text-xs text-muted-foreground">Not linked</span>}
        extraActions={
          <>
            <RowIconAction label="Link to a budget line" onClick={onLink} icon={<LinkLine className="h-4 w-4" />} />
            {onEdit && <RowIconAction label="Edit" onClick={onEdit} icon={<EditAction size={16} />} />}
          </>
        }
      />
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
