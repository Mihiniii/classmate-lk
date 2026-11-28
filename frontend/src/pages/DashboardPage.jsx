import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import api, { errorMessage } from "../api/client";
import {
  classMinutes, formatDay, formatDuration, formatLKR, formatTimeRange, sortBySchedule, todayDay,
} from "../utils/format";
import AppLayout, { EmptyState, Loading, StatCard } from "../components/AppLayout";
import ClassForm from "../components/ClassForm";
import {
  BookIcon, CalendarIcon, ClipboardCheckIcon, ClockIcon, PencilIcon, PlusIcon, TrashIcon, WalletIcon,
} from "../components/Icons";

export default function DashboardPage() {
  const { user } = useAuth();
  const isTeacher = user.role === "TEACHER";
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // null = form eka close, {} = aluth class, class object = edit
  const [editing, setEditing] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const url = user.role === "TEACHER" ? "/api/classes/my" : "/api/students/me/classes";
    api.get(url)
      .then((res) => setClasses(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [user.role]);

  function handleSaved(saved) {
    setClasses((prev) =>
      prev.some((c) => c.id === saved.id)
        ? prev.map((c) => (c.id === saved.id ? saved : c))
        : [...prev, saved]
    );
    setEditing(null);
  }

  async function handleDelete(c) {
    if (!window.confirm(`Delete "${c.subject} (${c.grade})"? Its enrollments, attendance and payment records will be deleted too.`)) {
      return;
    }
    setError("");
    setDeletingId(c.id);
    try {
      await api.delete(`/api/classes/${c.id}`);
      setClasses((prev) => prev.filter((x) => x.id !== c.id));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  const today = todayDay();
  const sorted = sortBySchedule(classes);
  const todayCount = classes.filter((c) => c.dayOfWeek === today).length;
  const weeklyMinutes = classes.reduce((sum, c) => sum + classMinutes(c), 0);
  const newClassButton = isTeacher && (
    <button onClick={() => setEditing({})} className="btn btn-primary">
      <PlusIcon />
      New class
    </button>
  );

  return (
    <AppLayout
      title={isTeacher ? "Classes" : "Classes I'm in"}
      subtitle={isTeacher ? "Your weekly timetable. Open a class to manage students, attendance and fees." : undefined}
      actions={newClassButton}>
      {error && <p className="alert-error">{error}</p>}
      {loading && <Loading />}

      {!loading && classes.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Total classes" value={classes.length} icon={<BookIcon />} />
          <StatCard label="Classes today" value={todayCount} hint={formatDay(today)} icon={<CalendarIcon />} />
          <StatCard label="Teaching time per week" value={formatDuration(weeklyMinutes)} icon={<ClockIcon />} />
        </section>
      )}

      {!loading && !error && classes.length === 0 && (
        <div className="card">
          <EmptyState icon={<BookIcon className="h-5 w-5" />} title="No classes yet"
            hint={isTeacher ? "Create your first class to start adding students, marking attendance and recording fees." : undefined}
            action={newClassButton} />
        </div>
      )}

      {classes.length > 0 && (
        <section className="card overflow-hidden">
          <div className="card-header">
            <div>
              <h2 className="card-title">Weekly timetable</h2>
              <p className="card-subtitle">Sorted by day and start time</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Day</th>
                  <th>Time</th>
                  <th className="num">Monthly fee</th>
                  {isTeacher && <th className="text-right"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody>
                {sorted.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        {isTeacher ? (
                          <Link to={`/classes/${c.id}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">
                            {c.subject}
                          </Link>
                        ) : (
                          <span className="font-medium text-slate-900">{c.subject}</span>
                        )}
                        <span className="badge badge-slate">{c.grade}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      {formatDay(c.dayOfWeek)}
                      {c.dayOfWeek === today && <span className="badge badge-brand ml-2">Today</span>}
                    </td>
                    <td className="whitespace-nowrap tabular-nums">{formatTimeRange(c)}</td>
                    <td className="num whitespace-nowrap font-medium text-slate-900">{formatLKR(c.monthlyFee)}</td>
                    {isTeacher && (
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <Link to={`/classes/${c.id}/attendance`} className="btn btn-ghost btn-sm" title="Attendance">
                            <ClipboardCheckIcon className="h-3.5 w-3.5" />
                            <span className="hidden xl:inline">Attendance</span>
                          </Link>
                          <Link to={`/classes/${c.id}/payments`} className="btn btn-ghost btn-sm" title="Payments">
                            <WalletIcon className="h-3.5 w-3.5" />
                            <span className="hidden xl:inline">Payments</span>
                          </Link>
                          <span className="mx-1 h-4 w-px bg-slate-200" />
                          <button onClick={() => setEditing(c)} className="btn btn-ghost btn-icon"
                            title="Edit class" aria-label={`Edit ${c.subject}`}>
                            <PencilIcon className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => handleDelete(c)} disabled={deletingId === c.id}
                            className="btn btn-danger btn-icon" title="Delete class" aria-label={`Delete ${c.subject}`}>
                            <TrashIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {editing && (
        <ClassForm key={editing.id ?? "new"} existing={editing.id ? editing : null}
          onSaved={handleSaved} onCancel={() => setEditing(null)} />
      )}
    </AppLayout>
  );
}
