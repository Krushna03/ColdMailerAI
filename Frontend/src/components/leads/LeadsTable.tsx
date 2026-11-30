import { useNavigate } from "react-router-dom";
import { MdDelete } from "react-icons/md";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import LeadsTableSkeleton from "../../loaders/LeadsTableSkeleton";
import {
  formatShortDate,
  isFollowUpOverdue,
  statusBadgeClass,
  statusLabel,
  getLeadCompanyName,
  getLeadJobTitle,
  getTagBadgeClass,
  verificationBadgeClass,
  verificationLabel,
  verificationScoreColor,
} from "./leadUtils";
import { getCategoryName } from "./CategorySelect";

interface LeadsTableProps {
  leads: any[];
  selectedLeadIds: Set<string>;
  onToggleLead: (id: string) => void;
  onToggleAll: () => void;
  onDeleteLead: (id: string) => void;
  isLoading: boolean;
  isDeleting: boolean;
}

export default function LeadsTable({
  leads,
  selectedLeadIds,
  onToggleLead,
  onToggleAll,
  onDeleteLead,
  isLoading,
  isDeleting,
}: LeadsTableProps) {
  const navigate = useNavigate();
  const allSelected =
    leads.length > 0 && leads.every((lead) => selectedLeadIds.has(lead._id));
  const someSelected = leads.some((lead) => selectedLeadIds.has(lead._id));

  if (isLoading && leads.length === 0) {
    return <LeadsTableSkeleton />;
  }

  if (!isLoading && leads.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-white/15 bg-surface-900 px-6 py-16 text-center">
        <p className="text-base font-semibold text-white">No contacts found</p>
        <p className="mt-1 text-xs text-gray-400 max-w-sm mx-auto">
          There are currently no contacts matching your search or filters. Try adjusting your filters or adding a new contact.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-surface-900">
      <Table className="min-w-full text-left text-xs sm:text-sm text-gray-200">
        <TableHeader className="border-b border-white/10 bg-surface-950 text-[11px] font-semibold tracking-wider text-gray-400 uppercase">
          <TableRow className="border-white/10 hover:bg-transparent">
            <TableHead className="h-9 px-3.5 py-2">
              <Checkbox
                checked={allSelected ? true : someSelected ? "indeterminate" : false}
                onCheckedChange={onToggleAll}
                aria-label="Select all leads"
              />
            </TableHead>
            <TableHead className="h-9 px-3.5 py-2 font-medium">Name</TableHead>
            <TableHead className="h-9 px-3.5 py-2 font-medium">Category</TableHead>
            <TableHead className="h-9 px-3.5 py-2 font-medium">Company</TableHead>
            <TableHead className="h-9 px-3.5 py-2 font-medium">Status</TableHead>
            <TableHead className="h-9 px-3.5 py-2 font-medium">Email Quality</TableHead>
            <TableHead className="h-9 px-3.5 py-2 font-medium text-center">Drafts</TableHead>
            <TableHead className="h-9 px-3.5 py-2 font-medium text-center">Sent</TableHead>
            <TableHead className="h-9 px-3.5 py-2 font-medium">Next follow-up</TableHead>
            <TableHead className="h-9 px-3.5 py-2 font-medium text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => {
            const checked = selectedLeadIds.has(lead._id);
            const overdue = isFollowUpOverdue(lead.nextFollowUpAt, "pending");
            const ver = lead.emailVerification || {};
            const verStatus = ver.status || "unknown";
            const verScore = ver.score;

            return (
              <TableRow
                key={lead._id}
                role="link"
                tabIndex={0}
                onClick={() => navigate(`/dashboard/leads/${lead._id}`)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    navigate(`/dashboard/leads/${lead._id}`);
                  }
                }}
                className="cursor-pointer border-b border-white/5 hover:bg-white/5 focus-visible:bg-white/5 focus-visible:outline-none transition-colors"
              >
                <TableCell
                  className="px-3.5 py-2.5"
                  onClick={(event) => event.stopPropagation()}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => onToggleLead(lead._id)}
                    aria-label={`Select ${lead.name}`}
                  />
                </TableCell>
                <TableCell className="px-3.5 py-2 font-medium text-white">
                  <span className="hover:underline underline-offset-2 block text-[14px]">
                    {lead.name}
                  </span>
                  {getLeadJobTitle(lead) && (
                    <span className="text-[11px] text-gray-400 font-normal block truncate max-w-[180px]">
                      {getLeadJobTitle(lead)}
                    </span>
                  )}
                </TableCell>
                <TableCell className="px-3.5 py-2.5 text-gray-300 text-[13px]">
                  {getCategoryName(lead.categoryId)}
                </TableCell>
                <TableCell className="px-3.5 py-2.5 text-gray-300">
                  <div>
                    <span className="text-[13px]">{getLeadCompanyName(lead.company) || "—"}</span>
                    {Array.isArray(lead.tags) && lead.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {lead.tags.slice(0, 2).map((t: string) => (
                          <span
                            key={t}
                            className={`inline-flex px-1.5 py-0.2 rounded text-[10px] ring-1 ring-inset ${getTagBadgeClass(
                              t
                            )}`}
                          >
                            {t}
                          </span>
                        ))}
                        {lead.tags.length > 2 && (
                          <span className="text-[10px] text-gray-400">
                            +{lead.tags.length - 2}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell className="px-3.5 py-2.5">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${statusBadgeClass(
                      lead.status
                    )}`}
                  >
                    {statusLabel(lead.status)}
                  </span>
                </TableCell>
                <TableCell className="px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${verificationBadgeClass(verStatus)}`}
                      title={ver.reason || verStatus}
                    >
                      {verificationLabel(verStatus)}
                    </span>
                    {verScore !== null && verScore !== undefined && verStatus !== "unknown" && (
                      <span className={`text-[10px] font-mono font-semibold ${verificationScoreColor(verScore)}`}>
                        {verScore}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="px-3.5 py-2.5 text-gray-300 text-center font-mono text-xs">
                  {lead.emailsGeneratedCount ?? 0}
                </TableCell>
                <TableCell className="px-3.5 py-2.5 text-gray-300 text-center font-mono text-xs">
                  {lead.emailsSentCount ?? 0}
                </TableCell>
                <TableCell
                  className={`px-3.5 py-2.5 text-xs text-center ${
                    overdue ? "font-medium text-red-400" : "text-gray-300"
                  }`}
                >
                  {lead.nextFollowUpAt
                    ? `${formatShortDate(lead.nextFollowUpAt)}${
                        overdue ? " · Overdue" : ""
                      }`
                    : "—"}
                </TableCell>
                <TableCell
                  className="px-3.5 py-2.5 text-right"
                  onClick={(event) => event.stopPropagation()}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isDeleting}
                    onClick={() => onDeleteLead(lead._id)}
                    className="h-7 w-7 p-0 text-gray-400 hover:bg-red-500/10 hover:text-red-300 rounded-md"
                    aria-label={`Delete ${lead.name}`}
                  >
                    <MdDelete className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
