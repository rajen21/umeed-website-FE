import { format } from "date-fns";
import type { SessionAssignment } from "../../services/attendanceApi";
import type { Session } from "../../types/session";
import type { Volunteer } from "../../types/volunteer";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Badge } from "../ui/badge";

export const ASSIGNMENT_STATUS_OPTIONS = [
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

const STATUS_STYLE_MAP: Record<string, string> = {
  assigned:
    "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800",
  in_progress:
    "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800",
  completed:
    "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800",
  cancelled:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

/** Format a session label consistently across assignment dropdowns and tables. */
export function formatSessionOptionLabel(session: Session): string {
  const dateLabel = session.session_date
    ? format(new Date(session.session_date), "MMM dd, yyyy")
    : "Unknown Date";
  const detail = session.title || session.location || "Session";
  return `${dateLabel} • ${detail}`;
}

/** Resolve volunteer display name from cached volunteers or nested API payload. */
export function resolveVolunteerName(
  assignment: SessionAssignment,
  volunteerMap: Record<string, Volunteer>,
): string {
  const volunteer = volunteerMap[assignment.volunteer_id];
  return (
    volunteer?.name ||
    volunteer?.full_name ||
    assignment.volunteer?.name ||
    "Unknown Volunteer"
  );
}

/** Format assignment or session date safely. */
export function formatAssignedDate(dateValue?: string | null): string {
  return dateValue ? format(new Date(dateValue), "MMM dd, yyyy") : "-";
}

interface VolunteerAssignmentCellProps {
  name: string;
  volunteer?: Volunteer;
}

/** Renders a volunteer avatar, name, and ID badge inside assignment tables. */
export function VolunteerAssignmentCell({
  name,
  volunteer,
}: VolunteerAssignmentCellProps) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="h-9 w-9 border">
        <AvatarImage
          src={volunteer?.profile_picture || ""}
          alt={name}
          className="object-cover"
        />
        <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
          {name.substring(0, 2).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div>
        <p className="font-medium text-sm">{name}</p>
        {volunteer?.volunteer_id && (
          <span className="inline-block bg-primary/10 text-primary px-1.5 py-0.5 rounded text-[10px] font-mono mt-0.5">
            {volunteer.volunteer_id}
          </span>
        )}
      </div>
    </div>
  );
}

/** Renders subject, topic, and notes summary for a student assignment row. */
export function AssignmentDetailsCell({
  assignment,
}: {
  assignment: SessionAssignment;
}) {
  const { subject, topic, notes } = assignment;
  if (!subject && !topic && !notes) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  return (
    <div className="space-y-0.5 max-w-[240px]">
      {subject && (
        <Badge variant="secondary" className="text-[11px] font-medium">
          {subject}
        </Badge>
      )}
      {topic && (
        <p className="text-sm font-medium text-foreground truncate" title={topic}>
          {topic}
        </p>
      )}
      {notes && (
        <p className="text-xs text-muted-foreground truncate" title={notes}>
          {notes}
        </p>
      )}
    </div>
  );
}

/** Status badge for student_assignments.status. */
export function AssignmentStatusBadge({
  status,
}: {
  status?: string | null;
}) {
  const normalized = (status || "assigned").toLowerCase();
  const label = normalized.replace("_", " ");
  const styleClass =
    STATUS_STYLE_MAP[normalized] ||
    "bg-secondary text-secondary-foreground border-border";

  return (
    <Badge variant="outline" className={`capitalize ${styleClass}`}>
      {label}
    </Badge>
  );
}
