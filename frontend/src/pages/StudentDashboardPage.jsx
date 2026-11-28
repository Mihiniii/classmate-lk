import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api, { errorMessage, fieldErrors } from "../api/client";
import { validateEmail } from "../utils/validation";
import { initials } from "../utils/format";
import AppLayout, { EmptyState } from "../components/AppLayout";
import StudentOverview from "../components/StudentOverview";
import { PlusIcon, UsersIcon } from "../components/Icons";

export default function StudentDashboardPage() {
  const { user } = useAuth();

  return (
    <AppLayout title="Dashboard"
      subtitle={`Welcome back, ${user.name.trim().split(/\s+/)[0]}. Here's an overview of your classes, notes, attendance and fees.`}>
      <StudentOverview basePath="/api/students/me" classesTitle="My classes" showNotes
        emptyHint="Ask your teacher to add you to a class using your email address." />
      <ParentsCard />
    </AppLayout>
  );
}

// Student ta thamange attendance saha payments balanna parents la add karaganna puluwan
function ParentsCard() {
  const [parents, setParents] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [removingId, setRemovingId] = useState(null);
  const [removeError, setRemoveError] = useState("");

  useEffect(() => {
    api.get("/api/students/me/parents")
      .then((res) => setParents(res.data))
      .catch((err) => setLoadError(errorMessage(err)));
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    const invalid = validateEmail(email, "Parent email")
      || (parents.some((p) => p.email.toLowerCase() === email.trim().toLowerCase())
        ? "This parent is already added" : "");
    setAddError(invalid);
    if (invalid) return;
    setAdding(true);
    try {
      const { data } = await api.post("/api/students/me/parents", { parentEmail: email.trim() });
      setParents((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      setEmail("");
    } catch (err) {
      setAddError(fieldErrors(err).parentEmail ?? errorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  async function handleRemove(p) {
    if (!window.confirm(`Stop sharing your attendance and payments with ${p.name}?`)) return;
    setRemoveError("");
    setRemovingId(p.id);
    try {
      await api.delete(`/api/students/me/parents/${p.id}`);
      setParents((prev) => prev.filter((x) => x.id !== p.id));
    } catch (err) {
      setRemoveError(errorMessage(err));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="card overflow-hidden">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            Parents
            <span className="badge badge-slate">{parents.length}</span>
          </h2>
          <p className="card-subtitle">Parents you add here can see your classes, attendance and payments.</p>
        </div>
      </div>

      <div className="card-toolbar">
        <form onSubmit={handleAdd} noValidate className="flex flex-col gap-2 sm:flex-row">
          <label className="block flex-1">
            <span className="sr-only">Parent email</span>
            <input type="email" maxLength={255} placeholder="Add a parent by email address" value={email}
              onChange={(e) => { setEmail(e.target.value); setAddError(""); }}
              aria-invalid={!!addError} className="input mt-0" />
          </label>
          <button type="submit" disabled={adding} className="btn btn-primary">
            <PlusIcon />
            {adding ? "Adding..." : "Add parent"}
          </button>
        </form>
        {addError && <p className="field-error">{addError}</p>}
      </div>

      {loadError && <p className="alert-error mx-5 mt-4">{loadError}</p>}
      {removeError && <p className="alert-error mx-5 mt-4">{removeError}</p>}

      {parents.length === 0 ? (
        <EmptyState icon={<UsersIcon className="h-5 w-5" />} title="No parents added yet"
          hint="Your parent needs to register with a Parent account first, then add their email above." />
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th className="text-right"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {parents.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="avatar">{initials(p.name)}</span>
                      <span className="font-medium text-slate-900">{p.name}</span>
                    </div>
                  </td>
                  <td className="text-slate-500">{p.email}</td>
                  <td className="text-right">
                    <button onClick={() => handleRemove(p)} disabled={removingId === p.id}
                      className="btn btn-danger btn-sm">
                      {removingId === p.id ? "Removing..." : "Remove"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
