import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api, { errorMessage } from "../api/client";
import { initials } from "../utils/format";
import AppLayout, { EmptyState, Loading } from "../components/AppLayout";
import StudentOverview from "../components/StudentOverview";
import { UsersIcon } from "../components/Icons";

export default function ParentDashboardPage() {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    api.get("/api/parents/me/children")
      .then((res) => {
        setChildren(res.data);
        setSelectedId(res.data[0]?.id ?? null);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const child = children.find((c) => c.id === selectedId);

  return (
    <AppLayout title="Dashboard"
      subtitle={`Welcome back, ${user.name.trim().split(/\s+/)[0]}. Follow your child's classes, attendance and fees.`}>
      {loading && <Loading />}
      {error && <p className="alert-error">{error}</p>}

      {!loading && !error && children.length === 0 && (
        <div className="card">
          <EmptyState icon={<UsersIcon className="h-5 w-5" />} title="No children linked yet"
            hint={`Ask your child to log in to their student account and add you as a parent using your email address (${user.email}).`} />
        </div>
      )}

      {children.length > 1 && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-slate-600">Viewing</span>
          <div className="inline-flex flex-wrap gap-0.5 rounded-md border border-slate-200 bg-white p-0.5 shadow-xs"
            role="tablist" aria-label="Choose a child">
            {children.map((c) => (
              <button key={c.id} type="button" role="tab" aria-selected={c.id === selectedId}
                onClick={() => setSelectedId(c.id)}
                className={`flex cursor-pointer items-center gap-2 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                  c.id === selectedId ? "bg-navy-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}>
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                  c.id === selectedId ? "bg-white/20" : "bg-slate-200 text-slate-600"
                }`}>
                  {initials(c.name)}
                </span>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* key eka nisa lamaya maru karaddi overview eka aluthen load wenawa */}
      {child && (
        <StudentOverview key={child.id} basePath={`/api/parents/me/children/${child.id}`}
          classesTitle={`${child.name}'s classes`}
          emptyHint={`${child.name} has not been added to any class yet.`} />
      )}
    </AppLayout>
  );
}
