import { Fragment, useEffect, useState } from "react";
import { useParams } from "react-router";
import api, { errorMessage, fieldErrors } from "../api/client";
import { formatDate, formatLKR, formatMonth, initials } from "../utils/format";
import { validateAmount } from "../utils/validation";
import AppLayout, { EmptyState, Loading, ProgressBar, StatCard } from "../components/AppLayout";
import { UsersIcon } from "../components/Icons";

const METHODS = { CASH: "Cash", BANK_TRANSFER: "Bank transfer", ONLINE: "Online" };
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

// Me masaya yyyy-mm widiyata (local time)
function thisMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function PaymentsPage() {
  const { id } = useParams();
  const [month, setMonth] = useState(thisMonth);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recordingFor, setRecordingFor] = useState(null);   // form eka open wela thiyena studentId
  const [undoingId, setUndoingId] = useState(null);

  const validMonth = MONTH_PATTERN.test(month);

  useEffect(() => {
    if (!MONTH_PATTERN.test(month)) return;
    let ignore = false;   // masaya ikmanin wenas kaloth parana response eka ain karanna
    api.get(`/api/classes/${id}/payments`, { params: { month } })
      .then((res) => {
        if (ignore) return;
        setSummary(res.data);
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
  }, [id, month]);

  // Record / undo walin passe summary eka backend eken aye gannawa
  async function reload() {
    try {
      const { data } = await api.get(`/api/classes/${id}/payments`, { params: { month } });
      setSummary(data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function handleMonthChange(e) {
    setMonth(e.target.value);
    setSummary(null);
    setRecordingFor(null);
    setError("");
    setLoading(true);
  }

  async function handleRecorded() {
    setRecordingFor(null);
    setError("");
    await reload();
  }

  async function handleUndo(s) {
    if (!window.confirm(`Undo ${s.studentName}'s payment for ${month}?`)) return;
    setError("");
    setUndoingId(s.paymentId);
    try {
      await api.delete(`/api/classes/${id}/payments/${s.paymentId}`);
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUndoingId(null);
    }
  }

  const total = summary ? summary.students.length : 0;
  const collectedPercent = summary && summary.expected > 0
    ? Math.round((summary.collected / summary.expected) * 100) : 0;

  return (
    <AppLayout title="Payments"
      subtitle={summary ? `${summary.subject} · ${formatMonth(month)}` : undefined}
      classTitle={summary?.subject}
      breadcrumbs={[
        { label: "Classes", to: "/" },
        { label: summary?.subject ?? "Class", to: `/classes/${id}` },
        { label: "Payments" },
      ]}
      actions={
        <label className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600">Month</span>
          <input type="month" required placeholder="2026-10" value={month} onChange={handleMonthChange}
            className="input mt-0 w-44" />
        </label>
      }>
      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Paid" value={summary.paidCount} hint={`of ${total} students`} tone="green" />
          <StatCard label="Unpaid" value={summary.unpaidCount} hint={`of ${total} students`} tone="red" />
          <div className="card p-4">
            <p className="text-sm font-medium text-slate-500">Collected</p>
            <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {formatLKR(summary.collected)}
            </p>
            <ProgressBar percent={collectedPercent} className="mt-2" />
            <p className="mt-1 text-xs text-slate-500">{collectedPercent}% of expected</p>
          </div>
          <StatCard label="Expected" value={formatLKR(summary.expected)}
            hint={`${total} × ${formatLKR(summary.monthlyFee)}`} />
        </div>
      )}

      {!validMonth && <p className="alert-error">Month must look like 2026-10</p>}
      {error && <p className="alert-error">{error}</p>}
      {validMonth && loading && <Loading />}

      {summary && (
        <section className="card overflow-hidden">
          {summary.students.length === 0 ? (
            <EmptyState icon={<UsersIcon className="h-5 w-5" />} title="No students in this class yet"
              hint="Add students from the class page before recording payments." />
          ) : (
            <>
              <div className="card-header">
                <div>
                  <h2 className="card-title">Fees for {formatMonth(month)}</h2>
                  <p className="card-subtitle">Monthly fee {formatLKR(summary.monthlyFee)} per student</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Status</th>
                      <th className="num">Amount</th>
                      <th>Method</th>
                      <th>Paid on</th>
                      <th className="text-right"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.students.map((s) => (
                      <Fragment key={s.studentId}>
                        <tr>
                          <td>
                            <div className="flex items-center gap-3">
                              <span className="avatar">{initials(s.studentName)}</span>
                              <span className="font-medium text-slate-900">{s.studentName}</span>
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${s.paid ? "badge-green" : "badge-red"}`}>
                              {s.paid ? "Paid" : "Unpaid"}
                            </span>
                          </td>
                          <td className="num whitespace-nowrap font-medium text-slate-900">
                            {s.paid ? formatLKR(s.amount) : <span className="text-slate-400">—</span>}
                          </td>
                          <td className="whitespace-nowrap">
                            {s.paid ? METHODS[s.method] ?? s.method : <span className="text-slate-400">—</span>}
                          </td>
                          <td className="whitespace-nowrap">
                            {s.paid ? formatDate(s.paidAt) : <span className="text-slate-400">—</span>}
                          </td>
                          <td className="text-right">
                            {s.paid ? (
                              <button onClick={() => handleUndo(s)} disabled={undoingId === s.paymentId}
                                className="btn btn-danger btn-sm">
                                {undoingId === s.paymentId ? "Undoing..." : "Undo"}
                              </button>
                            ) : (
                              recordingFor !== s.studentId && (
                                <button onClick={() => setRecordingFor(s.studentId)}
                                  className="btn btn-secondary btn-sm">
                                  Record payment
                                </button>
                              )
                            )}
                          </td>
                        </tr>
                        {!s.paid && recordingFor === s.studentId && (
                          <tr className="hover:bg-transparent">
                            <td colSpan={6} className="bg-slate-50/70">
                              <RecordPaymentForm classId={id} studentId={s.studentId} studentName={s.studentName}
                                month={month} defaultAmount={summary.monthlyFee}
                                onRecorded={handleRecorded} onCancel={() => setRecordingFor(null)} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </AppLayout>
  );
}

function RecordPaymentForm({ classId, studentId, studentName, month, defaultAmount, onRecorded, onCancel }) {
  const [amount, setAmount] = useState(defaultAmount);
  const [method, setMethod] = useState("CASH");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const invalid = validateAmount(amount, "Amount")
      || (note.trim().length > 200 ? "Note must be at most 200 characters" : "");
    setError(invalid);
    if (invalid) return;
    setSaving(true);
    try {
      await api.post(`/api/classes/${classId}/payments`, {
        studentId,
        month,
        amount: Number(amount),
        method,
        note: note.trim() || null,
      });
      await onRecorded();
    } catch (err) {
      const fields = Object.values(fieldErrors(err));
      setError(fields.length > 0 ? fields.join(", ") : errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3 py-1">
      <p className="text-sm font-medium text-slate-900">
        Record {formatMonth(month)} payment for {studentName}
      </p>
      {error && <p className="alert-error">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-[10rem_12rem_1fr]">
        <label className="block">
          <span className="label">Amount (LKR)</span>
          <input type="text" inputMode="numeric" autoFocus value={amount}
            onChange={(e) => { setAmount(e.target.value); setError(""); }} className="input" />
        </label>
        <label className="block">
          <span className="label">Method</span>
          <select value={method} onChange={(e) => setMethod(e.target.value)} className="input">
            {Object.entries(METHODS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Note <span className="font-normal text-slate-400">(optional)</span></span>
          <input type="text" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)}
            className="input" />
        </label>
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="btn btn-secondary btn-sm">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
          {saving ? "Saving..." : "Save payment"}
        </button>
      </div>
    </form>
  );
}
