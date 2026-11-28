import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import { initials } from "../utils/format";
import {
  ChevronRightIcon, ClipboardCheckIcon, GridIcon, LogoIcon, LogOutIcon, MenuIcon, WalletIcon, XIcon, BookIcon,
} from "./Icons";

const ROLE_LABELS = { TEACHER: "Teacher", STUDENT: "Student", PARENT: "Parent" };

// Login unata passe hama page ekakama podu layout eka: wame sidebar eka, uda page header eka.
// breadcrumbs = [{ label, to? }], classTitle = class page ekaka nam sidebar eke pennana class nama
export default function AppLayout({ title, subtitle, breadcrumbs, actions, classTitle, children }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:flex">
        <Sidebar classTitle={classTitle} />
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-20 flex h-14 items-center justify-between bg-navy-900 px-4 lg:hidden">
        <Brand />
        <button type="button" onClick={() => setMenuOpen(true)}
          className="btn btn-icon text-navy-200 hover:bg-white/10 hover:text-white" aria-label="Open menu">
          <MenuIcon className="h-5 w-5" />
        </button>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMenuOpen(false)} />
          {/* Link ekak click kalama menu eka wahanawa */}
          <div className="relative flex h-full w-72 max-w-[85%]"
            onClick={(e) => e.target.closest("a") && setMenuOpen(false)}>
            <Sidebar classTitle={classTitle} />
            <button type="button" onClick={() => setMenuOpen(false)}
              className="btn btn-icon absolute right-3 top-3.5 text-navy-200 hover:bg-white/10 hover:text-white"
              aria-label="Close menu">
              <XIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {(title || actions || breadcrumbs) && (
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
            {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
            <div className={`flex flex-wrap items-end justify-between gap-4 ${breadcrumbs ? "mt-2" : ""}`}>
              <div className="min-w-0">
                {title && <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900">{title}</h1>}
                {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-600 text-white">
        <LogoIcon className="h-[18px] w-[18px]" />
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-white">ClassMate LK</span>
    </Link>
  );
}

function Sidebar({ classTitle }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const classId = pathname.match(/^\/classes\/(\d+)/)?.[1];
  const isTeacher = user.role === "TEACHER";

  function handleLogout() {
    if (!window.confirm("Are you sure you want to log out?")) return;
    logout();
  }

  return (
    <div className="flex w-full flex-col bg-navy-900">
      <div className="flex h-14 shrink-0 items-center px-5 lg:h-16">
        <Brand />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Main">
        <div className="space-y-0.5">
          <NavItem to="/" end icon={GridIcon} label={isTeacher ? "Classes" : "Dashboard"} />
        </div>

        {isTeacher && classId && (
          <div>
            <p className="mb-1.5 truncate px-3 text-[11px] font-semibold uppercase tracking-wider text-navy-400">
              {classTitle || "Current class"}
            </p>
            <div className="space-y-0.5">
              <NavItem to={`/classes/${classId}`} end icon={BookIcon} label="Overview" />
              <NavItem to={`/classes/${classId}/attendance`} icon={ClipboardCheckIcon} label="Attendance" />
              <NavItem to={`/classes/${classId}/payments`} icon={WalletIcon} label="Payments" />
            </div>
          </div>
        )}
      </nav>

      <div className="flex shrink-0 items-center gap-3 border-t border-white/10 px-4 py-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
          {initials(user.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{user.name}</p>
          <p className="truncate text-xs text-navy-300">{ROLE_LABELS[user.role] ?? user.role}</p>
        </div>
        <button type="button" onClick={handleLogout} title="Log out" aria-label="Log out"
          className="btn btn-icon text-navy-300 hover:bg-white/10 hover:text-white">
          <LogOutIcon />
        </button>
      </div>
    </div>
  );
}

function NavItem({ to, end, icon: Icon, label }) {
  return (
    <NavLink to={to} end={end}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
          isActive ? "bg-white/10 text-white" : "text-navy-200 hover:bg-white/5 hover:text-white"
        }`
      }>
      {({ isActive }) => (
        <>
          <Icon className={`h-[18px] w-[18px] ${isActive ? "text-brand-400" : "text-navy-400"}`} />
          {label}
        </>
      )}
    </NavLink>
  );
}

function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRightIcon className="h-3.5 w-3.5 text-slate-400" />}
            {item.to
              ? <Link to={item.to} className="hover:text-slate-900">{item.label}</Link>
              : <span className="font-medium text-slate-700" aria-current="page">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// Summary gana pennana card eka. tone = label eka langa podi tita eke paata
export function StatCard({ label, value, hint, icon, tone }) {
  const dots = {
    brand: "bg-brand-500",
    green: "bg-emerald-500",
    red: "bg-red-500",
    amber: "bg-amber-500",
    slate: "bg-slate-400",
  };
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-medium text-slate-500">
          {tone && <span className={`h-2 w-2 rounded-full ${dots[tone]}`} />}
          {label}
        </p>
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

// Progress bar eka (inline style naha - CSP eka style attributes block karana nisa SVG use karanawa)
export function ProgressBar({ percent, tone = "green", className = "" }) {
  const fills = { green: "fill-emerald-500", brand: "fill-brand-600", amber: "fill-amber-500", red: "fill-red-500" };
  const width = Math.min(100, Math.max(0, percent ?? 0));
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-slate-100 ${className}`} aria-hidden="true">
      <svg className="block h-full w-full">
        <rect width={`${width}%`} height="100%" className={fills[tone]} />
      </svg>
    </div>
  );
}

// List ekak his welawata pennana kotasa
export function EmptyState({ icon, title, hint, action }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      {icon && (
        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 shadow-xs">
          {icon}
        </span>
      )}
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-slate-500">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// Load wena welawata pennana kotasa
export function Loading({ label = "Loading..." }) {
  return (
    <div className="flex items-center gap-2 text-sm text-slate-500" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" />
      {label}
    </div>
  );
}
