import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import api, { errorMessage, fieldErrors } from "../api/client";
import { validateEmail } from "../utils/validation";
import { classMinutes, formatDate, formatDay, formatDuration, formatLKR, formatTimeRange, initials } from "../utils/format";
import AppLayout, { EmptyState, Loading, StatCard } from "../components/AppLayout";
import ClassNotes from "../components/ClassNotes";
import {
  CalendarIcon, ClipboardCheckIcon, ClockIcon, PlusIcon, UsersIcon, WalletIcon,
} from "../components/Icons";

export default function ClassDetailsPage() {
  const { id } = useParams();
  const [tuitionClass, setTuitionClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [removingId, setRemovingId] = useState(null);
  const [removeError, setRemoveError] = useState("");

  useEffect(() => {
    Promise.all([api.get(`/api/classes/${id}`), api.get(`/api/classes/${id}/students`)])
      .then(([classRes, studentsRes]) => {
        setTuitionClass(classRes.data);
        setStudents(studentsRes.data);
      })
      .catch((err) => setLoadError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleAdd(e) {
    e.preventDefault();
    const invalid = validateEmail(email, "Student email")
      || (students.some((s) => s.studentEmail.toLowerCase() === email.trim().toLowerCase())
        ? "Student is already in this class" : "");
    setAddError(invalid);
    if (invalid) return;
    setAdding(true);
    try {
      const { data } = await api.post(`/api/classes/${id}/students`, { studentEmail: email.trim() });
      setStudents((prev) =>
        [...prev, data].sort((a, b) => a.studentName.localeCompare(b.studentName))
      );
      setEmail("");
    } catch (err) {
      setAddError(fieldErrors(err).studentEmail ?? errorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  async function handleRemove(s) {
    if (!window.confirm(`Remove ${s.studentName} from this class?`)) return;
    setRemoveError("");
    setRemovingId(s.studentId);
    try {
      await api.delete(`/api/classes/${id}/students/${s.studentId}`);
      setStudents((prev) => prev.filter((x) => x.studentId !== s.studentId));
    } catch (err) {
      setRemoveError(errorMessage(err));
    } finally {
      setRemovingId(null);
    }
  }

  const c = tuitionClass;

  return (
    <AppLayout
      title={c?.subject}
      subtitle={c && `${c.grade} · ${formatDay(c.dayOfWeek)}s, ${formatTimeRange(c)}`}
      classTitle={c && `${c.subject} · ${c.grade}`}
      breadcrumbs={[{ label: "Classes", to: "/" }, { label: c?.subject ?? "Class" }]}
      actions={c && (
        <>
          <Link to={`/classes/${id}/payments`} className="btn btn-secondary">
            <WalletIcon />
            Payments
          </Link>
          <Link to={`/classes/${id}/attendance`} className="btn btn-primary">
            <ClipboardCheckIcon />
            Mark attendance
          </Link>
        </>
      )}>
      {loading && <Loading />}
      {loadError && <p className="alert-error">{loadError}</p>}

      {c && (
        <>
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Students" value={students.length} icon={<UsersIcon />} />
            <StatCard label="Day" value={formatDay(c.dayOfWeek)} hint="Every week" icon={<CalendarIcon />} />
            <StatCard label="Time" value={formatTimeRange(c)} hint={formatDuration(classMinutes(c))}
              icon={<ClockIcon />} />
            <StatCard label="Monthly fee" value={formatLKR(c.monthlyFee)} hint="Per student"
              icon={<WalletIcon />} />
          </section>

          <section className="card overflow-hidden">
            <div className="card-header">
              <div>
                <h2 className="card-title">
                  Students
                  <span className="badge badge-slate">{students.length}</span>
                </h2>
                <p className="card-subtitle">Students must have a ClassMate LK student account.</p>
              </div>
            </div>

            <div className="card-toolbar">
              <form onSubmit={handleAdd} noValidate className="flex flex-col gap-2 sm:flex-row">
                <label className="block flex-1">
                  <span className="sr-only">Student email</span>
                  <input type="email" maxLength={255} placeholder="Add a student by email address" value={email}
                    onChange={(e) => { setEmail(e.target.value); setAddError(""); }}
                    aria-invalid={!!addError} className="input mt-0" />
                </label>
                <button type="submit" disabled={adding} className="btn btn-primary">
                  <PlusIcon />
                  {adding ? "Adding..." : "Add student"}
                </button>
              </form>
              {addError && <p className="field-error">{addError}</p>}
            </div>

            {removeError && <p className="alert-error mx-5 mt-4">{removeError}</p>}

            {students.length === 0 ? (
              <EmptyState icon={<UsersIcon className="h-5 w-5" />} title="No students in this class yet"
                hint="Add a registered student using their email address above." />
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Joined</th>
                      <th className="text-right"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.studentId}>
                        <td>
                          <div className="flex items-center gap-3">
                            <span className="avatar">{initials(s.studentName)}</span>
                            <span className="font-medium text-slate-900">{s.studentName}</span>
                          </div>
                        </td>
                        <td className="text-slate-500">{s.studentEmail}</td>
                        <td className="whitespace-nowrap text-slate-500">{formatDate(s.joinedDate)}</td>
                        <td className="text-right">
                          <button onClick={() => handleRemove(s)} disabled={removingId === s.studentId}
                            className="btn btn-danger btn-sm">
                            {removingId === s.studentId ? "Removing..." : "Remove"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <ClassNotes classId={id} />
        </>
      )}
    </AppLayout>
  );
}
