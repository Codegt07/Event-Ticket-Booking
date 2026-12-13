import { Link, useLocation } from "react-router-dom";
import { getUserRole } from "../lib/auth";
import { LogoutButton } from "./LogoutButton";

export function SiteHeader() {
  const { pathname } = useLocation();
  const isBookingsPage = pathname === "/bookings";
  const accessToken = window.localStorage.getItem("moment.accessToken");
  const role = getUserRole(accessToken);
  const hasAccessToken = accessToken !== null;
  const isAdmin = role === "admin";

  return (
    <header className="flex h-[92px] flex-wrap items-center justify-between border-b border-line max-[700px]:h-auto max-[700px]:min-h-[72px] max-[700px]:py-3">
      <Link
        className="inline-flex items-center gap-2.5 text-ink no-underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
        to="/"
        aria-label="Moment home"
      >
        <span
          className="grid size-[35px] place-items-center rounded-full bg-crimson pb-[3px] pr-[2px] font-editorial text-xl font-bold tracking-[-2px] text-white max-[700px]:size-[31px] max-[700px]:text-lg"
          aria-hidden="true"
        >
          m.
        </span>
        <span className="text-[21px] font-bold tracking-[-1px] max-[700px]:text-[17px]">
          moment
        </span>
      </Link>

      <nav
        className="ml-[75px] flex items-center gap-[38px] max-[700px]:order-3 max-[700px]:ml-0 max-[700px]:flex max-[700px]:w-full max-[700px]:justify-between max-[700px]:gap-4 max-[700px]:border-t max-[700px]:border-line max-[700px]:pt-3 max-[700px]:pb-1"
        aria-label="Main navigation"
      >
        <Link
          className={`text-[15px] font-medium no-underline transition-colors hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:text-[13px] ${
            pathname === "/events" ? "text-crimson" : "text-muted"
          }`}
          to="/events"
          aria-current={pathname === "/events" ? "page" : undefined}
        >
          Discover
        </Link>
        {!isAdmin && <Link
          className={`text-[15px] font-medium no-underline transition-colors hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:text-[13px] ${
            isBookingsPage ? "text-crimson" : "text-muted"
          }`}
          to="/bookings"
          aria-current={isBookingsPage ? "page" : undefined}
        >
          My bookings
        </Link>}
        {isAdmin && (
          <Link
            className={`text-[15px] font-medium no-underline transition-colors hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:text-[13px] ${
              pathname.startsWith("/admin") ? "text-crimson" : "text-muted"
            }`}
            to="/admin"
            aria-current={pathname.startsWith("/admin") ? "page" : undefined}
          >
            Admin portal
          </Link>
        )}
      </nav>

      <div className="flex items-center gap-[26px] max-[700px]:gap-[15px]">
        {hasAccessToken ? (
          <>
            {isAdmin && (
              <Link
                className="inline-flex min-h-[43px] items-center justify-center gap-[12px] rounded-sm bg-crimson px-[17px] text-sm font-semibold text-white no-underline transition hover:-translate-y-0.5 hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:min-h-[38px] max-[700px]:px-[11px] max-[700px]:text-xs"
                to="/admin/events"
              >
                Manage events <span aria-hidden="true">↗</span>
              </Link>
            )}
            <LogoutButton className="max-[700px]:text-[13px]" />
          </>
        ) : (
          <>
            <Link
              className="text-[15px] font-medium text-muted no-underline transition-colors hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:text-[13px]"
              to="/login"
            >
              Log in
            </Link>
            <Link
              className="inline-flex min-h-[43px] items-center justify-center gap-[15px] rounded-sm bg-crimson px-[17px] text-sm font-semibold text-white no-underline transition hover:-translate-y-0.5 hover:bg-crimson-dark hover:shadow-[0_10px_24px_rgb(143_22_41_/_15%)] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:min-h-[38px] max-[700px]:gap-2 max-[700px]:px-[11px] max-[700px]:text-xs"
              to="/register"
            >
              Create account
              <span aria-hidden="true">↗</span>
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
