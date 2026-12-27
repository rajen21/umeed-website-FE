import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  Eye,
  Minus,
  RotateCcw,
  Search,
  Star,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  attendanceApi,
  type StudentProgressItem,
  type StudentProgressTrend,
} from '../../services/attendanceApi';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { ScrollArea } from '../ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { AssignmentStatusBadge, formatAssignedDate } from './AssignmentCells';
import { StarRating } from './StarRating';

type TimeframeFilter = 'all' | '30d' | '90d';

function getDateFromForTimeframe(timeframe: TimeframeFilter): string | undefined {
  if (timeframe === 'all') return undefined;
  const days = timeframe === '30d' ? 30 : 90;
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

function TrendBadge({
  trend,
  needsAttention,
  delta,
  ratedCount,
}: {
  trend: StudentProgressTrend;
  needsAttention: boolean;
  delta: number | null;
  ratedCount: number;
}) {
  if (ratedCount === 0) {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        Unrated
      </Badge>
    );
  }

  if (trend === 'improving') {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800"
      >
        <TrendingUp className="w-3 h-3" />
        Improving{delta !== null ? ` (+${delta})` : ''}
      </Badge>
    );
  }

  if (trend === 'declining') {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800"
      >
        <TrendingDown className="w-3 h-3" />
        Declining{delta !== null ? ` (${delta})` : ''}
      </Badge>
    );
  }

  if (needsAttention) {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800"
      >
        <AlertTriangle className="w-3 h-3" />
        Needs Support
      </Badge>
    );
  }

  if (trend === 'stable') {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800"
      >
        <Minus className="w-3 h-3" />
        Stable
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="text-muted-foreground">
      1 Rating
    </Badge>
  );
}

/** Admin view to monitor student learning progress via session assignment ratings. */
export function StudentProgressView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [trendFilter, setTrendFilter] = useState('all');
  const [ratingBandFilter, setRatingBandFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [timeframeFilter, setTimeframeFilter] = useState<TimeframeFilter>('all');
  const [selectedStudent, setSelectedStudent] = useState<StudentProgressItem | null>(null);

  const dateFrom = useMemo(() => getDateFromForTimeframe(timeframeFilter), [timeframeFilter]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['student-assignment-progress', subjectFilter, dateFrom],
    queryFn: () =>
      attendanceApi.getStudentProgress({
        subject: subjectFilter !== 'all' ? subjectFilter : undefined,
        dateFrom,
      }),
  });

  const filteredStudents = useMemo(() => {
    const list = data?.students ?? [];
    const q = searchTerm.trim().toLowerCase();

    return list.filter((student) => {
      if (q) {
        const matchesName = student.fullName.toLowerCase().includes(q);
        const matchesRoll = (student.rollNumber ?? '').toLowerCase().includes(q);
        if (!matchesName && !matchesRoll) return false;
      }

      if (classFilter !== 'all' && (student.classGrade ?? '') !== classFilter) {
        return false;
      }

      if (locationFilter !== 'all' && (student.locationCode ?? '') !== locationFilter) {
        return false;
      }

      if (trendFilter !== 'all') {
        if (trendFilter === 'needs_attention') {
          if (!student.needsAttention) return false;
        } else if (student.trend !== trendFilter) {
          return false;
        }
      }

      if (ratingBandFilter !== 'all') {
        if (ratingBandFilter === 'unrated') {
          if (student.ratedCount > 0) return false;
        } else if (student.averageRating === null) {
          return false;
        } else if (ratingBandFilter === 'high' && student.averageRating < 4) {
          return false;
        } else if (
          ratingBandFilter === 'medium' &&
          (student.averageRating < 3 || student.averageRating >= 4)
        ) {
          return false;
        } else if (ratingBandFilter === 'low' && student.averageRating >= 3) {
          return false;
        }
      }

      return true;
    });
  }, [data?.students, searchTerm, classFilter, locationFilter, trendFilter, ratingBandFilter]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    trendFilter !== 'all' ||
    ratingBandFilter !== 'all' ||
    subjectFilter !== 'all' ||
    classFilter !== 'all' ||
    locationFilter !== 'all' ||
    timeframeFilter !== 'all';

  const resetFilters = () => {
    setSearchTerm('');
    setTrendFilter('all');
    setRatingBandFilter('all');
    setSubjectFilter('all');
    setClassFilter('all');
    setLocationFilter('all');
    setTimeframeFilter('all');
  };

  const summary = data?.summary;
  const filterOptions = data?.filterOptions;

  return (
    <div className="space-y-6">
      {isError && (
        <div className="bg-destructive/15 text-destructive p-4 rounded-md border border-destructive/20 text-sm">
          Failed to load student progress: {(error as Error)?.message || 'Unknown error'}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-none shadow-sm bg-card/60">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Overall Avg Rating
              </p>
              <h3 className="text-2xl font-bold mt-1">
                {summary?.overallAverageRating !== null &&
                summary?.overallAverageRating !== undefined
                  ? `${summary.overallAverageRating} / 5`
                  : 'N/A'}
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/20">
              <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-card/60">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Improving
              </p>
              <h3 className="text-2xl font-bold mt-1">{summary?.improvingCount ?? 0}</h3>
            </div>
            <div className="p-3 rounded-xl bg-green-100 text-green-600 dark:bg-green-900/20">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-card/60">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Needs Attention
              </p>
              <h3 className="text-2xl font-bold mt-1">{summary?.needsAttentionCount ?? 0}</h3>
            </div>
            <div className="p-3 rounded-xl bg-red-100 text-red-600 dark:bg-red-900/20">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-card/60">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Rated Sessions
              </p>
              <h3 className="text-2xl font-bold mt-1">{summary?.totalRatedSessions ?? 0}</h3>
            </div>
            <div className="p-3 rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/20">
              <Award className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">Student Learning Progress</CardTitle>
              <Badge variant="secondary" className="font-mono">
                {filteredStudents.length}
              </Badge>
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1.5 w-fit">
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filters
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search student or roll no..."
                className="pl-9"
              />
            </div>

            <Select value={trendFilter} onValueChange={setTrendFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Progress Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Progress Statuses</SelectItem>
                <SelectItem value="needs_attention">Needs Attention / Low</SelectItem>
                <SelectItem value="improving">Improving</SelectItem>
                <SelectItem value="declining">Declining</SelectItem>
                <SelectItem value="stable">Stable</SelectItem>
                <SelectItem value="insufficient_data">Single / Unrated</SelectItem>
              </SelectContent>
            </Select>

            <Select value={ratingBandFilter} onValueChange={setRatingBandFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Rating Band" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Rating Levels</SelectItem>
                <SelectItem value="high">High (4.0 – 5.0 ★)</SelectItem>
                <SelectItem value="medium">Average (3.0 – 3.9 ★)</SelectItem>
                <SelectItem value="low">Needs Support (&lt; 3.0 ★)</SelectItem>
                <SelectItem value="unrated">Unrated Only</SelectItem>
              </SelectContent>
            </Select>

            <Select value={subjectFilter} onValueChange={setSubjectFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Subject" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Subjects</SelectItem>
                {(filterOptions?.subjects ?? []).map((subject) => (
                  <SelectItem key={subject} value={subject}>
                    {subject}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Class / Grade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {(filterOptions?.classes ?? []).map((cls) => (
                  <SelectItem key={cls} value={cls}>
                    Class {cls}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Center Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {(filterOptions?.locations ?? []).map((loc) => (
                  <SelectItem key={loc} value={loc}>
                    {loc}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={timeframeFilter}
              onValueChange={(v) => setTimeframeFilter(v as TimeframeFilter)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Timeframe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
                <SelectItem value="90d">Last 90 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 overflow-hidden w-full rounded-md border border-border">
            <div className="overflow-x-auto w-full">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Student</TableHead>
                    <TableHead>Average Rating</TableHead>
                    <TableHead className="hidden md:table-cell">Latest &amp; Recent</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead className="hidden lg:table-cell">Subject Insights</TableHead>
                    <TableHead className="text-right">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center py-10 text-muted-foreground animate-pulse"
                      >
                        Calculating student progress...
                      </TableCell>
                    </TableRow>
                  ) : filteredStudents.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                        No students match the selected filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredStudents.map((student) => {
                      const recentRatings = student.history
                        .filter((h) => h.rating !== null)
                        .slice(-5)
                        .map((h) => h.rating as number);

                      return (
                        <TableRow
                          key={student.studentId}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-9 w-9 border">
                                <AvatarImage
                                  src={student.imageUrl || ''}
                                  alt={student.fullName}
                                  className="object-cover"
                                />
                                <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold text-xs">
                                  {student.fullName.substring(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-sm">{student.fullName}</p>
                                <p className="text-xs text-muted-foreground">
                                  {[
                                    student.rollNumber,
                                    student.classGrade ? `Class ${student.classGrade}` : null,
                                    student.locationCode,
                                  ]
                                    .filter(Boolean)
                                    .join(' • ') || 'Active student'}
                                </p>
                              </div>
                            </div>
                          </TableCell>

                          <TableCell>
                            {student.averageRating !== null ? (
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <StarRating
                                    value={Math.round(student.averageRating)}
                                    readonly
                                    size="sm"
                                  />
                                  <span className="text-sm font-semibold tabular-nums">
                                    {student.averageRating}
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  {student.ratedCount} rated of {student.totalAssignments} sessions
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">No ratings yet</span>
                            )}
                          </TableCell>

                          <TableCell className="hidden md:table-cell">
                            {student.latestRating !== null ? (
                              <div className="space-y-1">
                                <span className="text-sm font-medium">
                                  Latest: {student.latestRating}/5
                                </span>
                                {recentRatings.length > 1 && (
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground font-mono">
                                    {recentRatings.map((r, idx) => (
                                      <span key={idx}>
                                        {idx > 0 ? '→ ' : ''}
                                        {r}★
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>

                          <TableCell>
                            <TrendBadge
                              trend={student.trend}
                              needsAttention={student.needsAttention}
                              delta={student.delta}
                              ratedCount={student.ratedCount}
                            />
                          </TableCell>

                          <TableCell className="hidden lg:table-cell">
                            {student.subjectBreakdown.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5 max-w-[260px]">
                                {student.weakestSubject &&
                                  student.weakestSubject.averageRating < 3.5 && (
                                    <Badge
                                      variant="outline"
                                      className="text-[11px] border-amber-300 text-amber-800 dark:text-amber-300"
                                    >
                                      Focus: {student.weakestSubject.subject} (
                                      {student.weakestSubject.averageRating}★)
                                    </Badge>
                                  )}
                                {student.strongestSubject && (
                                  <Badge variant="secondary" className="text-[11px]">
                                    Best: {student.strongestSubject.subject} (
                                    {student.strongestSubject.averageRating}★)
                                  </Badge>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>

                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedStudent(student)}
                              className="gap-1.5"
                            >
                              <Eye className="w-4 h-4" />
                              History
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Student Progress Drill-Down Dialog */}
      <Dialog
        open={!!selectedStudent}
        onOpenChange={(open) => {
          if (!open) setSelectedStudent(null);
        }}
      >
        <DialogContent className="sm:max-w-[680px] max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 flex-wrap">
              <span>{selectedStudent?.fullName}</span>
              {selectedStudent && (
                <TrendBadge
                  trend={selectedStudent.trend}
                  needsAttention={selectedStudent.needsAttention}
                  delta={selectedStudent.delta}
                  ratedCount={selectedStudent.ratedCount}
                />
              )}
            </DialogTitle>
            <DialogDescription>
              {[
                selectedStudent?.rollNumber,
                selectedStudent?.classGrade ? `Class ${selectedStudent.classGrade}` : null,
                selectedStudent?.locationCode,
              ]
                .filter(Boolean)
                .join(' • ') || 'Session-by-session rating history'}
            </DialogDescription>
          </DialogHeader>

          {selectedStudent && (
            <div className="space-y-5 overflow-hidden flex flex-col">
              {/* Metrics Row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border p-3 bg-muted/30">
                  <p className="text-xs text-muted-foreground">Average Rating</p>
                  <p className="text-xl font-bold mt-0.5">
                    {selectedStudent.averageRating !== null
                      ? `${selectedStudent.averageRating} / 5`
                      : 'N/A'}
                  </p>
                </div>
                <div className="rounded-lg border p-3 bg-muted/30">
                  <p className="text-xs text-muted-foreground">Latest Rating</p>
                  <p className="text-xl font-bold mt-0.5">
                    {selectedStudent.latestRating !== null
                      ? `${selectedStudent.latestRating} / 5`
                      : 'N/A'}
                  </p>
                </div>
                <div className="rounded-lg border p-3 bg-muted/30">
                  <p className="text-xs text-muted-foreground">Rated Sessions</p>
                  <p className="text-xl font-bold mt-0.5">
                    {selectedStudent.ratedCount} / {selectedStudent.totalAssignments}
                  </p>
                </div>
              </div>

              {/* Subject Breakdown */}
              {selectedStudent.subjectBreakdown.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-primary" />
                    Subject Performance
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {selectedStudent.subjectBreakdown.map((subj) => (
                      <div key={subj.subject} className="rounded-md border p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium truncate">{subj.subject}</span>
                          <span className="font-semibold tabular-nums">
                            {subj.averageRating} ★ ({subj.count})
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              subj.averageRating >= 4
                                ? 'bg-green-500'
                                : subj.averageRating >= 3
                                  ? 'bg-amber-500'
                                  : 'bg-red-500'
                            }`}
                            style={{ width: `${(subj.averageRating / 5) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Session History */}
              <div className="space-y-2 flex-1 min-h-0 flex flex-col">
                <h4 className="text-sm font-semibold flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-primary" />
                  Session History
                </h4>
                <ScrollArea className="max-h-[260px] pr-3">
                  {selectedStudent.history.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-6 text-center">
                      No assignments recorded yet for this timeframe.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {[...selectedStudent.history].reverse().map((entry) => (
                        <div
                          key={entry.id}
                          className="rounded-lg border p-3 bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-medium">
                                {formatAssignedDate(entry.sessionDate)}
                              </span>
                              {entry.sessionTitle && (
                                <span className="text-xs text-muted-foreground truncate">
                                  • {entry.sessionTitle}
                                </span>
                              )}
                              <AssignmentStatusBadge status={entry.status} />
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Mentor: <span className="text-foreground">{entry.volunteerName}</span>
                              {entry.subject ? ` • ${entry.subject}` : ''}
                              {entry.topic ? ` (${entry.topic})` : ''}
                            </p>
                            {entry.notes && (
                              <p className="text-xs text-muted-foreground italic">
                                &ldquo;{entry.notes}&rdquo;
                              </p>
                            )}
                          </div>

                          <div className="shrink-0">
                            <StarRating value={entry.rating} readonly size="sm" showValue />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
