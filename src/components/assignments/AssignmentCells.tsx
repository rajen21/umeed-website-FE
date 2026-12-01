import { format } from "date-fns";
import type { SessionAssignment } from "../../services/attendanceApi";
import type { Session } from "../../types/session";
import type { Volunteer } from "../../types/volunteer";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";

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

/** Format assignment creation date safely. */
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
