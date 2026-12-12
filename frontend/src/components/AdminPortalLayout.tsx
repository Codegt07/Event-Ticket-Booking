import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { SiteShell } from "./SiteShell";
import { SiteHeader } from "./SiteHeader";
import { LogoutButton } from "./LogoutButton";

type AdminPortalLayoutProps = {
  children: ReactNode;
};

export function AdminPortalLayout({ children }: AdminPortalLayoutProps) {
  const { pathname } = useLocation();

  return (
    <SiteShell>
      <header className="flex min-h-[86px] items-center justify-between border-b border-line max-[700px]:min-h-[72px]">
        <Link
          className="inline-flex items-center gap-2.5 text-ink no-underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
          to="/"
          aria-label="Moment home"
        >
          <span
            className="grid size-[35px] place-items-center rounded-full bg-crimson pb-[3px] pr-[2px] font-editorial text-xl font-bold tracking-[-2px] text-white"
            aria-hidden="true"
          >
            m.
          </span>
          <span className="text-[21px] font-bold tracking-[-1px]">
            moment
          </span>
        </Link>
        <div className="flex items-center gap-5">
          <span className="text-xs font-bold tracking-[1.4px] text-crimson uppercase max-[700px]:hidden">
            Admin portal
          </span>
          <Link
            className="text-sm font-semibold text-muted no-underline hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
            to="/"
          >
            View public site
          </Link>
          <LogoutButton />
        </div>
      </header>

      <div className="grid min-h-[calc(100vh-86px)] grid-cols-[220px_minmax(0,1fr)] max-[800px]:grid-cols-1">
        <aside className="border-r border-line py-9 pr-5 max-[800px]:border-r-0 max-[800px]:border-b max-[800px]:py-4 max-[800px]:pr-0">
          <p className="mb-3 text-[11px] font-bold tracking-[1.5px] text-muted uppercase max-[800px]:hidden">
            Workspace
          </p>
          <nav
            className="grid gap-1 max-[800px]:flex max-[800px]:flex-wrap"
            aria-label="Admin navigation"
          >
            <Link
              className={`rounded-sm px-3 py-3 text-sm font-semibold no-underline transition hover:bg-crimson-wash hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-crimson-soft ${
                pathname === "/admin"
                  ? "bg-crimson-wash text-crimson"
                  : "text-muted"
              }`}
              to="/admin"
              aria-current={pathname === "/admin" ? "page" : undefined}
            >
              Dashboard
            </Link>
            <Link
              className={`rounded-sm px-3 py-3 text-sm font-semibold no-underline transition hover:bg-crimson-wash hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-crimson-soft ${
                pathname.startsWith("/admin/events")
                  ? "bg-crimson-wash text-crimson"
                  : "text-muted"
              }`}
              to="/admin/events"
              aria-current={
                pathname.startsWith("/admin/events") ? "page" : undefined
              }
            >
              Manage events
            </Link>
          </nav>
        </aside>
        <div className="min-w-0 py-9 pl-8 max-[800px]:py-6 max-[800px]:pl-0">
          {children}
        </div>
      </div>
    </SiteShell>
  );
}

export function AdminPortalDenied() {
  return (
    <SiteShell>
      <SiteHeader />
      <main className="px-[5.3%] pt-[77px] pb-24 max-[1020px]:px-[2%] max-[700px]:px-0 max-[700px]:pt-12">
        <section className="border border-line bg-[#fffdfa] px-7 py-[42px] text-center">
          <p className="m-0 text-xs font-bold tracking-[1.65px] text-crimson uppercase">
            Admin area
          </p>
          <h1 className="mt-3 mb-2 font-editorial text-[34px] leading-tight text-ink">
            Admin access required.
          </h1>
          <p className="m-0 text-base leading-7 text-muted">
            Sign in with an administrator account to manage events.
          </p>
          <Link
            className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-sm bg-crimson px-5 text-sm font-bold text-white no-underline hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
            to="/login"
          >
            Log in
          </Link>
        </section>
      </main>
    </SiteShell>
  );
}
