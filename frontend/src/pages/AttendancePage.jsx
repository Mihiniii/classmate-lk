import { useEffect, useState } from "react";
import { useParams } from "react-router";
import api, { errorMessage } from "../api/client";
import { formatDate, initials } from "../utils/format";
import AppLayout, { EmptyState, Loading, StatCard } from "../components/AppLayout";
import { CheckIcon, UsersIcon } from "../components/Icons";

const STATUSES = [
  { value: "PRESENT", label: "Present", active: "bg-emerald-600 text-white shadow-xs" },
  { value: "ABSENT", label: "Absent", active: "bg-red-600 text-white shadow-xs" },
  { value: "LATE", label: "Late", active: "bg-amber-500 text-white shadow-xs" },
];

// Ada dawasa yyyy-mm-dd widiyata (local time; toISOString eka UTC nisa dawasa wenas wenna puluwan)
function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function AttendancePage() {
  const { id } = useParams();
  const [date, setDate] = useState(today);
  const [subject, setSubject] = useState("");
  const [students, setStudents] = useState([]);
  // studentId -> "PRESENT" | "ABSENT" | "LATE" (mark nokala aya meke naha)
  const [marks, setMarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const isFuture = date > today();

  function applyResponse(data) {
    setSubject(data.subject);
    setStudents(data.students);
    setMarks(Object.fromEntries(data.students.filter((s) => s.status).map((s) => [s.studentId, s.status])));
  }

  useEffect(() => {
    if (!date || date > today()) return;
    let ignore = false;   // date eka ikmanin wenas kaloth parana response eka ain karanna
    api.get(`/api/classes/${id}/attendance`, { params: { date } })
      .then((res) => {
        if (ignore) return;
        applyResponse(res.data);
        setError("");
      })
      .catch((err) => {
        if (!ignore) setError(errorMessage(err));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id, date]);

  function handleDateChange(e) {
    setDate(e.target.value);
    setStudents([]);
    setMarks({});
    setError("");
    setSaved(false);
    setLoading(true);
  }

  function handleMark(studentId, status) {
    setMarks((prev) => ({ ...prev, [studentId]: status }));
    setSaved(false);
  }

  // Okkoma present widiyata mark karanawa (passe wenas karanna puluwan)
  function handleMarkAll() {
    setMarks(Object.fromEntries(students.map((s) => [s.studentId, "PRESENT"])));
    setSaved(false);
  }

  async function handleSave() {
    setError("");
    setSaved(false);
    setSaving(true);
    const records = students
      .filter((s) => marks[s.studentId])
      .map((s) => ({ studentId: s.studentId, status: marks[s.studentId] }));
    try {
      const { data } = await api.post(`/api/classes/${id}/attendance`, { date, records });
      applyResponse(data);
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const counts = { PRESENT: 0, ABSENT: 0, LATE: 0 };
  students.forEach((s) => {
    if (marks[s.studentId]) counts[marks[s.studentId]]++;
  });
  const markedCount = counts.PRESENT + counts.ABSENT + counts.LATE;
  const showList = date && !isFuture && !loading;

  return (
    <AppLayout title="Attendance"
      subtitle={subject ? `${subject} · ${date && !isFuture ? formatDate(date) : "Choose a date"}` : undefined}
      classTitle={subject || undefined}
      breadcrumbs={[
        { label: "Classes", to: "/" },
        { label: subject || "Class", to: `/classes/${id}` },
        { label: "Attendance" },
      ]}
      actions={
        <label className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600">Date</span>
          <input type="date" required max={today()} value={date} onChange={handleDateChange}
            className="input mt-0 w-44" />
        </label>
      }>
      {showList && students.length > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Present" value={counts.PRESENT} tone="green" />
          <StatCard label="Absent" value={counts.ABSENT} tone="red" />
          <StatCard label="Late" value={counts.LATE} tone="amber" />
          <StatCard label="Not marked" value={students.length - markedCount} tone="slate" />
        </div>
      )}

      {isFuture && <p className="alert-error">Cannot mark attendance for a future date</p>}
      {error && <p className="alert-error">{error}</p>}
      {date && !isFuture && loading && <Loading />}

      {showList && !(error && students.length === 0) && (
        <section className="card overflow-hidden">
          {students.length === 0 ? (
            <EmptyState icon={<UsersIcon className="h-5 w-5" />} title="No students in this class yet"
              hint="Add students from the class page before marking attendance." />
          ) : (
            <>
              <div className="card-header">
                <div>
                  <h2 className="card-title">Register</h2>
                  <p className="card-subtitle">{students.length} students</p>
                </div>
                <button type="button" onClick={handleMarkAll} className="btn btn-secondary btn-sm">
                  <CheckIcon className="h-3.5 w-3.5" />
                  Mark all present
                </button>
              </div>

              <ul className="divide-y divide-slate-100">
                {students.map((s) => (
                  <li key={s.studentId}
                    className="flex flex-col gap-2.5 px-5 py-3 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="avatar">{initials(s.studentName)}</span>
                      <span className="truncate text-sm font-medium text-slate-900">{s.studentName}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-0.5 self-start rounded-md border border-slate-200 bg-slate-50 p-0.5 sm:self-auto"
                      role="group" aria-label={`Attendance for ${s.studentName}`}>
                      {STATUSES.map((st) => (
                        <button key={st.value} type="button" onClick={() => handleMark(s.studentId, st.value)}
                          aria-pressed={marks[s.studentId] === st.value}
                          className={`cursor-pointer rounded px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                            marks[s.studentId] === st.value
                              ? st.active
                              : "text-slate-600 hover:bg-white hover:text-slate-900"
                          }`}>
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
                <p className="text-sm text-slate-600">
                  <span className="font-medium text-slate-900 tabular-nums">{markedCount}</span> of {students.length} marked
                </p>
                <div className="flex items-center gap-4">
                  {saved && (
                    <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-700" role="status">
                      <CheckIcon />
                      Saved
                    </span>
                  )}
                  <button onClick={handleSave} disabled={saving || markedCount === 0} className="btn btn-primary">
                    {saving ? "Saving..." : "Save attendance"}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </AppLayout>
  );
}
