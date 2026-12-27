import apiClient from '../lib/apiClient';
import { runInBatches } from '../lib/utils';

export interface AttendanceRecord {
  id: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  marked_at: string;
  student_id?: string;
  volunteer_id?: string;
  session_id: string;
}

export interface SessionAssignment {
  id: string;
  session_id: string | null;
  volunteer_id: string;
  student_id: string;
  session_date: string;
  subject?: string | null;
  topic?: string | null;
  notes?: string | null;
  status?: string | null;
  rating?: number | null;
  created_at?: string | null;
  volunteer?: { name: string | null } | null;
  student?: { full_name: string | null } | null;
  sessions?: {
    id: string;
    title: string | null;
    date: string;
    session_date: string | null;
    location: string | null;
  } | null;
}

export interface CreateSessionAssignmentPayload {
  session_id: string;
  volunteer_id: string;
  student_id: string;
  session_date?: string;
  subject?: string;
  topic?: string;
  notes?: string;
  status?: string;
  rating?: number | null;
}

export interface UpdateSessionAssignmentPayload {
  volunteer_id?: string;
  subject?: string | null;
  topic?: string | null;
  notes?: string | null;
  status?: string | null;
  rating?: number | null;
}

export type StudentProgressTrend = 'improving' | 'declining' | 'stable' | 'insufficient_data';

export interface StudentSubjectProgress {
  subject: string;
  averageRating: number;
  latestRating: number;
  count: number;
}

export interface StudentProgressHistoryItem {
  id: string;
  sessionId: string | null;
  sessionTitle: string | null;
  sessionDate: string;
  location: string | null;
  volunteerId: string;
  volunteerName: string;
  subject: string | null;
  topic: string | null;
  notes: string | null;
  status: string;
  rating: number | null;
}

export interface StudentProgressItem {
  studentId: string;
  fullName: string;
  rollNumber: string | null;
  classGrade: string | null;
  locationCode: string | null;
  imageUrl: string | null;
  totalAssignments: number;
  ratedCount: number;
  averageRating: number | null;
  latestRating: number | null;
  previousRating: number | null;
  delta: number | null;
  trend: StudentProgressTrend;
  needsAttention: boolean;
  weakestSubject: StudentSubjectProgress | null;
  strongestSubject: StudentSubjectProgress | null;
  subjectBreakdown: StudentSubjectProgress[];
  history: StudentProgressHistoryItem[];
}

export interface StudentProgressResponse {
  summary: {
    totalStudents: number;
    ratedStudentsCount: number;
    overallAverageRating: number | null;
    improvingCount: number;
    decliningCount: number;
    needsAttentionCount: number;
    totalRatedSessions: number;
  };
  filterOptions: {
    subjects: string[];
    classes: string[];
    locations: string[];
  };
  students: StudentProgressItem[];
}

export interface StudentProgressQuery {
  search?: string;
  classGrade?: string;
  locationCode?: string;
  subject?: string;
  trend?: string;
  ratingBand?: string;
  dateFrom?: string;
  dateTo?: string;
}

type MarkStudentPayload = {
  student_id: string;
  session_id: string;
  status: string;
};

type MarkVolunteerPayload = {
  volunteer_id: string;
  session_id: string;
  status: string;
};

/** Query params: send snake_case and camelCase aliases for BE compatibility. */
function withAttendanceQueryAliases(
  params?: Record<string, string | undefined>,
): Record<string, string> | undefined {
  if (!params) return undefined;

  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue;
    out[key] = value;

    if (key === 'session_id') out.sessionId = value;
    if (key === 'student_id') out.studentId = value;
    if (key === 'volunteer_id') out.volunteerId = value;
  }
  return Object.keys(out).length ? out : undefined;
}

function studentAttendanceBody(data: MarkStudentPayload) {
  return {
    student_id: data.student_id,
    session_id: data.session_id,
    status: data.status,
    studentId: data.student_id,
    sessionId: data.session_id,
  };
}

function volunteerAttendanceBody(data: MarkVolunteerPayload) {
  return {
    volunteer_id: data.volunteer_id,
    session_id: data.session_id,
    status: data.status,
    volunteerId: data.volunteer_id,
    sessionId: data.session_id,
  };
}

export const attendanceApi = {
  getStudentAttendance: (params?: Record<string, string | undefined>) =>
    apiClient
      .get<AttendanceRecord[]>('/student_attendance', {
        params: withAttendanceQueryAliases(params),
      })
      .then((r) => r.data),

  markStudentAttendance: (data: MarkStudentPayload) =>
    apiClient.post('/student_attendance', studentAttendanceBody(data)).then((r) => r.data),

  /** Upsert many student rows for one session (fewer round-trips on mobile). */
  markStudentAttendanceBulk: (
    session_id: string,
    records: { student_id: string; status: string }[],
  ) =>
    apiClient
      .post('/student_attendance/bulk', {
        session_id,
        sessionId: session_id,
        records: records.map((r) => ({
          student_id: r.student_id,
          studentId: r.student_id,
          status: r.status,
        })),
      })
      .then((r) => r.data),

  getVolunteerAttendance: (params?: Record<string, string | undefined>) =>
    apiClient
      .get<AttendanceRecord[]>('/volunteer_attendance', {
        params: withAttendanceQueryAliases(params),
      })
      .then((r) => r.data),

  markVolunteerAttendance: (data: MarkVolunteerPayload) =>
    apiClient.post('/volunteer_attendance', volunteerAttendanceBody(data)).then((r) => r.data),

  markVolunteerAttendanceBulk: (
    session_id: string,
    records: { volunteer_id: string; status: string }[],
  ) =>
    apiClient
      .post('/volunteer_attendance/bulk', {
        session_id,
        sessionId: session_id,
        records: records.map((r) => ({
          volunteer_id: r.volunteer_id,
          volunteerId: r.volunteer_id,
          status: r.status,
        })),
      })
      .then((r) => r.data),

  getStudentProgress: (params?: StudentProgressQuery) =>
    apiClient
      .get<StudentProgressResponse>('/student_attendance/assignments/progress', { params })
      .then((r) => r.data),

  getAssignments: (sessionId: string) =>
    apiClient
      .get<SessionAssignment[]>(`/student_attendance/assignments/${sessionId}`)
      .then((r) => r.data),

  getAssignmentsByStudent: (studentId: string) =>
    apiClient
      .get<SessionAssignment[] | SessionAssignment | null>('/student_attendance/assignments', {
        params: { student_id: studentId },
      })
      .then((r) => {
        if (Array.isArray(r.data)) return r.data;
        return r.data ? [r.data] : [];
      }),

  createAssignment: (data: CreateSessionAssignmentPayload) =>
    apiClient
      .post<SessionAssignment>('/student_attendance/assignments', {
        session_id: data.session_id,
        volunteer_id: data.volunteer_id,
        student_id: data.student_id,
        sessionId: data.session_id,
        volunteerId: data.volunteer_id,
        studentId: data.student_id,
        ...(data.session_date ? { session_date: data.session_date } : {}),
        ...(data.subject !== undefined ? { subject: data.subject } : {}),
        ...(data.topic !== undefined ? { topic: data.topic } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.rating !== undefined ? { rating: data.rating } : {}),
      })
      .then((r) => r.data),

  createAssignmentsBulk: (data: {
    session_id: string;
    volunteer_id: string;
    student_ids: string[];
    session_date?: string;
    subject?: string;
    topic?: string;
    notes?: string;
    status?: string;
    rating?: number | null;
  }) =>
    apiClient
      .post<{ created: number; skipped: number; failed: number }>(
        '/student_attendance/assignments/bulk',
        {
          session_id: data.session_id,
          volunteer_id: data.volunteer_id,
          student_ids: data.student_ids,
          sessionId: data.session_id,
          volunteerId: data.volunteer_id,
          studentIds: data.student_ids,
          ...(data.session_date ? { session_date: data.session_date } : {}),
          ...(data.subject !== undefined ? { subject: data.subject } : {}),
          ...(data.topic !== undefined ? { topic: data.topic } : {}),
          ...(data.notes !== undefined ? { notes: data.notes } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
          ...(data.rating !== undefined ? { rating: data.rating } : {}),
        },
      )
      .then((r) => r.data),

  updateAssignment: (id: string, data: UpdateSessionAssignmentPayload) =>
    apiClient
      .patch<SessionAssignment>(`/student_attendance/assignments/${id}`, {
        ...(data.volunteer_id ? { volunteer_id: data.volunteer_id } : {}),
        ...(data.subject !== undefined ? { subject: data.subject } : {}),
        ...(data.topic !== undefined ? { topic: data.topic } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.rating !== undefined ? { rating: data.rating } : {}),
      })
      .then((r) => r.data),

  deleteAssignment: (id: string) =>
    apiClient.delete(`/student_attendance/assignments/${id}`).then((r) => r.data),
};

async function saveWithBulkFallback<T extends { status: string }>(
  session_id: string,
  changes: T[],
  bulk: (sessionId: string, records: T[]) => Promise<unknown>,
  single: (record: T & { session_id: string }) => Promise<unknown>,
) {
  if (!changes.length) return;

  try {
    await bulk(session_id, changes);
    return;
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } }).response?.status;
    // Older API without /bulk — fall back to small batched single marks
    if (status !== 404 && status !== 405) throw error;
  }

  await runInBatches(changes, 6, (record) => single({ ...record, session_id }));
}

export async function saveStudentSessionAttendance(
  session_id: string,
  changes: { student_id: string; status: string }[],
) {
  return saveWithBulkFallback(
    session_id,
    changes,
    (sid, records) => attendanceApi.markStudentAttendanceBulk(sid, records),
    (record) =>
      attendanceApi.markStudentAttendance({
        student_id: record.student_id,
        session_id: record.session_id,
        status: record.status,
      }),
  );
}

export async function saveVolunteerSessionAttendance(
  session_id: string,
  changes: { volunteer_id: string; status: string }[],
) {
  return saveWithBulkFallback(
    session_id,
    changes,
    (sid, records) => attendanceApi.markVolunteerAttendanceBulk(sid, records),
    (record) =>
      attendanceApi.markVolunteerAttendance({
        volunteer_id: record.volunteer_id,
        session_id: record.session_id,
        status: record.status,
      }),
  );
}

/** Normalize attendance rows from API (snake_case or camelCase ids). */
export function attendanceRecordToMap(
  records: AttendanceRecord[] | undefined,
  personKey: 'student_id' | 'volunteer_id',
): Record<string, AttendanceRecord['status']> {
  const map: Record<string, AttendanceRecord['status']> = {};
  if (!records) return map;

  records.forEach((row) => {
    const raw = row as AttendanceRecord & {
      studentId?: string;
      volunteerId?: string;
    };
    const personId =
      raw[personKey] ?? (personKey === 'student_id' ? raw.studentId : raw.volunteerId);
    if (personId && raw.status) {
      map[personId] = raw.status;
    }
  });
  return map;
}

/** Assign one volunteer to multiple students (uses /assignments/bulk with sequential fallback). */
export async function createAssignmentsForVolunteer(
  session_id: string,
  volunteer_id: string,
  student_ids: string[],
  details?: {
    session_date?: string;
    subject?: string;
    topic?: string;
    notes?: string;
    status?: string;
    rating?: number | null;
  },
): Promise<{ created: number; skipped: number; failed: number }> {
  try {
    return await attendanceApi.createAssignmentsBulk({
      session_id,
      volunteer_id,
      student_ids,
      ...details,
    });
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } }).response?.status;
    // Older API without /assignments/bulk — fall back to sequential single calls
    // so concurrent transactions do not contend on the same volunteer lock.
    if (status !== 404 && status !== 405) throw error;
  }

  let created = 0;
  let skipped = 0;
  let failed = 0;
  let firstError: unknown = null;

  for (const student_id of student_ids) {
    try {
      await attendanceApi.createAssignment({
        session_id,
        volunteer_id,
        student_id,
        ...details,
      });
      created += 1;
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } }).response?.status;
      if (status === 409) {
        skipped += 1;
      } else {
        failed += 1;
        if (!firstError) firstError = error;
      }
    }
  }

  if (created === 0 && skipped === 0 && firstError) {
    throw firstError;
  }

  return { created, skipped, failed };
}
