import { ClipboardCheckIcon, LogoIcon, UsersIcon, WalletIcon } from "./Icons";

const FEATURES = [
  { Icon: UsersIcon, title: "Classes and students", text: "Keep every class, schedule and student list in one place." },
  { Icon: ClipboardCheckIcon, title: "Attendance", text: "Mark a whole class in seconds and see each student's record." },
  { Icon: WalletIcon, title: "Monthly fees", text: "Record payments and see who has paid at a glance." },
];

const YEAR = new Date().getFullYear();

// Login saha Register pages dekatama podu layout eka
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-navy-900 px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between">
        {/* Podi grid pattern ekak background ekata */}
        <svg className="absolute inset-0 h-full w-full text-white/[0.04]" aria-hidden="true">
          <defs>
            <pattern id="auth-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M32 0H0v32" fill="none" stroke="currentColor" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#auth-grid)" />
        </svg>

        <div className="relative flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-600">
            <LogoIcon className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">ClassMate LK</span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            The simple way to run your tuition classes.
          </h2>
          <p className="mt-3 text-navy-200">
            Built for teachers, students and parents in Sri Lanka.
          </p>
          <ul className="mt-10 space-y-6">
            {FEATURES.map(({ Icon, title: t, text }) => (
              <li key={t} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white/10 text-brand-300 ring-1 ring-white/10">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <p className="font-medium">{t}</p>
                  <p className="mt-0.5 text-sm text-navy-300">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-navy-400">© {YEAR} ClassMate LK</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-600 text-white">
              <LogoIcon className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-slate-900">ClassMate LK</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>

          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
