import { useEffect, useRef, useState } from "react";
import api, { downloadFile, errorMessage } from "../api/client";
import {
  formatDate, formatDay, formatFileSize, formatLKR, formatMonth, formatTimeRange, sortBySchedule,
} from "../utils/format";
import { EmptyState, Loading, ProgressBar, StatCard } from "./AppLayout";
import { BookIcon, ClipboardCheckIcon, DownloadIcon, FileIcon, WalletIcon } from "./Icons";

const METHODS = { CASH: "Cash", BANK_TRANSFER: "Bank transfer", ONLINE: "Online" };
const STATUS_BADGES = { PRESENT: "badge-green", ABSENT: "badge-red", LATE: "badge-amber" };
const STATUS_LABELS = { PRESENT: "Present", ABSENT: "Absent", LATE: "Late" };

// Me masaya yyyy-mm widiyata (local time)
function thisMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// Attendance % eka: LATE unath class ekata awa nisa present widiyata gannawa. Records nathnam null
function attendancePercent(records) {
  if (records.length === 0) return null;
  const attended = records.filter((r) => r.status !== "ABSENT").length;
  return Math.round((attended / records.length) * 100);
}

// Ek student kenekge classes, attendance saha payments pennana kotasa.
// Student dashboard eke (basePath = /api/students/me) saha parent dashboard eke
// (basePath = /api/parents/me/children/{id}) dekema use karanawa.
// showNotes: class notes (PDF) pennanne student ta witharai, parent ta nemei.
export default function StudentOverview({ basePath, classesTitle, emptyHint, showNotes = false }) {
  const [classes, setClasses] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notes, setNotes] = useState([]);
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);   // history eka filter karana class eka
  const historyRef = useRef(null);

  useEffect(() => {
    Promise.all([
      api.get(`${basePath}/classes`),
      api.get(`${basePath}/attendance`),
      api.get(`${basePath}/payments`),
      showNotes ? api.get(`${basePath}/notes`) : { data: [] },
    ])
      .then(([classesRes, attendanceRes, paymentsRes, notesRes]) => {
        setClasses(classesRes.data);
        setAttendance(attendanceRes.data);
        setPayments(paymentsRes.data);
        setNotes(notesRes.data);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [basePath, showNotes]);

  function handleSelect(classId) {
    setSelectedId(classId);
    historyRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleDownload(n) {
    setDownloadError("");
    setDownloadingId(n.noteId);
    try {
      await downloadFile(`/api/classes/${n.classId}/notes/${n.noteId}/file`, n.fileName);
    } catch {
      setDownloadError(`Could not download "${n.title}". Please try again.`);
    } finally {
      setDownloadingId(null);
    }
  }

  if (loading) return <Loading />;
  if (error) return <p className="alert-error">{error}</p>;

  const month = thisMonth();
  const paidThisMonth = new Set(payments.filter((p) => p.month === month).map((p) => p.classId));
  const unpaidCount = classes.filter((c) => !paidThisMonth.has(c.id)).length;
  const overallPercent = attendancePercent(attendance);

  const selected = classes.find((c) => c.id === selectedId);
  const shownAttendance = selected ? attendance.filter((a) => a.classId === selected.id) : attendance;
  const shownPayments = selected ? payments.filter((p) => p.classId === selected.id) : payments;
  const shownNotes = selected ? notes.filter((n) => n.classId === selected.id) : notes;

  const attendedCount = attendance.filter((a) => a.status !== "ABSENT").length;

  return (
    <>
      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Classes" value={classes.length} icon={<BookIcon />} />
        <StatCard label="Overall attendance"
          value={overallPercent === null ? "—" : `${overallPercent}%`}
          hint={overallPercent === null ? "No records yet" : `${attendedCount} of ${attendance.length} classes attended`}
          icon={<ClipboardCheckIcon />} />
        <StatCard label="Unpaid this month" value={unpaidCount} hint={formatMonth(month)}
          tone={classes.length === 0 ? undefined : unpaidCount > 0 ? "red" : "green"} icon={<WalletIcon />} />
      </section>

      <section className="card overflow-hidden">
        <div className="card-header">
          <div>
            <h2 className="card-title">{classesTitle}</h2>
            <p className="card-subtitle">Select a class to filter the history below.</p>
          </div>
        </div>

        {classes.length === 0 ? (
          <EmptyState icon={<BookIcon className="h-5 w-5" />} title="No classes yet" hint={emptyHint} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Teacher</th>
                  <th>Schedule</th>
                  <th className="num">Monthly fee</th>
                  <th className="w-40">Attendance</th>
                  <th>{formatMonth(month)}</th>
                </tr>
              </thead>
              <tbody>
                {sortBySchedule(classes).map((c) => {
                  const percent = attendancePercent(attendance.filter((a) => a.classId === c.id));
                  const paid = paidThisMonth.has(c.id);
                  return (
                    <tr key={c.id} className={selectedId === c.id ? "bg-brand-50/60 hover:bg-brand-50/60" : ""}>
                      <td>
                        <button type="button" onClick={() => handleSelect(c.id)}
                          className="cursor-pointer text-left font-medium text-slate-900 hover:text-brand-700 hover:underline"
                          title="Show history for this class">
                          {c.subject}
                        </button>
                        <p className="text-xs text-slate-500">{c.grade}</p>
                      </td>
                      <td className="whitespace-nowrap">{c.teacherName}</td>
                      <td className="whitespace-nowrap">
                        {formatDay(c.dayOfWeek)}
                        <p className="text-xs text-slate-500 tabular-nums">{formatTimeRange(c)}</p>
                      </td>
                      <td className="num whitespace-nowrap">{formatLKR(c.monthlyFee)}</td>
                      <td>
                        {percent === null ? (
                          <span className="text-xs text-slate-400">Not marked yet</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <ProgressBar percent={percent} tone={percent >= 75 ? "green" : percent >= 50 ? "amber" : "red"} />
                            <span className="w-9 shrink-0 text-right text-xs font-medium text-slate-700 tabular-nums">
                              {percent}%
                            </span>
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${paid ? "badge-green" : "badge-red"}`}>
                          {paid ? "Paid" : "Unpaid"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div ref={historyRef} className="scroll-mt-20 space-y-6">
        {selected && (
          <div className="alert-info flex flex-wrap items-center justify-between gap-3 py-2.5">
            <span>
              Showing history for <span className="font-semibold">{selected.subject}</span> only
            </span>
            <button onClick={() => setSelectedId(null)} className="btn btn-secondary btn-sm">
              Show all classes
            </button>
          </div>
        )}

        {showNotes && (
          <section className="card overflow-hidden">
            <div className="card-header">
              <h2 className="card-title">Class notes</h2>
            </div>
            {downloadError && <p className="alert-error mx-5 mt-4">{downloadError}</p>}
            {shownNotes.length === 0 ? (
              <EmptyState icon={<FileIcon className="h-5 w-5" />} title="No notes yet"
                hint="PDF notes your teachers upload will appear here." />
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Class</th>
                      <th className="num">Size</th>
                      <th>Uploaded</th>
                      <th className="text-right"><span className="sr-only">Download</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownNotes.map((n) => (
                      <tr key={n.noteId}>
                        <td>
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                              <FileIcon className="h-4 w-4" />
                            </span>
                            <span className="font-medium text-slate-900">{n.title}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap">{n.subject}</td>
                        <td className="num whitespace-nowrap text-slate-500">{formatFileSize(n.fileSize)}</td>
                        <td className="whitespace-nowrap text-slate-500">{formatDate(n.uploadedAt)}</td>
                        <td className="text-right">
                          <button onClick={() => handleDownload(n)} disabled={downloadingId === n.noteId}
                            className="btn btn-secondary btn-sm">
                            <DownloadIcon className="h-3.5 w-3.5" />
                            {downloadingId === n.noteId ? "Downloading..." : "Download"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="card-header">
              <h2 className="card-title">Attendance history</h2>
            </div>
            {shownAttendance.length === 0 ? (
              <EmptyState icon={<ClipboardCheckIcon className="h-5 w-5" />} title="No attendance records yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Class</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownAttendance.map((a) => (
                      <tr key={`${a.classId}-${a.date}`}>
                        <td className="whitespace-nowrap text-slate-900">{formatDate(a.date)}</td>
                        <td>{a.subject}</td>
                        <td>
                          <span className={`badge ${STATUS_BADGES[a.status] ?? "badge-slate"}`}>
                            {STATUS_LABELS[a.status] ?? a.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="card-header">
              <h2 className="card-title">Payment history</h2>
            </div>
            {shownPayments.length === 0 ? (
              <EmptyState icon={<WalletIcon className="h-5 w-5" />} title="No payments yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Class</th>
                      <th className="num">Amount</th>
                      <th>Method</th>
                      <th>Paid on</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownPayments.map((p) => (
                      <tr key={p.paymentId}>
                        <td className="whitespace-nowrap text-slate-900">{formatMonth(p.month)}</td>
                        <td>{p.subject}</td>
                        <td className="num whitespace-nowrap font-medium text-slate-900">{formatLKR(p.amount)}</td>
                        <td className="whitespace-nowrap">{METHODS[p.method] ?? p.method}</td>
                        <td className="whitespace-nowrap text-slate-500">{formatDate(p.paidAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
