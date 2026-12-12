import type { ReactNode } from "react";
import { Link } from "react-router-dom";

type AuthFormShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthFormShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthFormShellProps) {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_50%_42%,rgb(247_232_233_/_66%),transparent_48%),#fffdfa] px-8 max-[600px]:px-[18px]">
      <header className="mx-auto flex h-[92px] w-full max-w-[1440px] items-center justify-between border-b border-line max-[600px]:h-[72px]">
        <Link
          className="inline-flex items-center gap-2.5 text-ink no-underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
          to="/"
          aria-label="Moment home"
        >
          <span
            className="grid size-[35px] place-items-center rounded-full bg-crimson pb-[3px] pr-[2px] font-editorial text-xl font-bold tracking-[-2px] text-white max-[600px]:size-[31px] max-[600px]:text-lg"
            aria-hidden="true"
          >
            m.
          </span>
          <span className="text-[21px] font-bold tracking-[-1px] max-[600px]:text-[17px]">
            moment
          </span>
        </Link>
        <Link
          className="inline-flex items-center gap-[9px] text-[15px] font-semibold text-muted no-underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[600px]:text-[13px]"
          to="/"
        >
          <span aria-hidden="true">←</span> Back to Moment
        </Link>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-93px)] max-w-[1440px] flex-col items-center justify-center py-[56px] pb-[72px] max-[600px]:min-h-[calc(100vh-73px)] max-[600px]:py-[35px] max-[600px]:pb-12">
        <section
          className="w-full max-w-[520px] border border-[#eee6e2] bg-white px-[46px] pt-[43px] pb-[30px] shadow-[0_24px_80px_rgb(73_41_35_/_7%)] max-[600px]:px-6 max-[600px]:pt-8 max-[600px]:pb-[25px]"
          aria-labelledby="auth-title"
        >
          <p className="m-0 text-xs font-bold tracking-[1.65px] text-crimson uppercase">
            {eyebrow}
          </p>
          <h1
            className="mt-[13px] mb-[10px] font-editorial text-[clamp(40px,6vw,50px)] leading-[1.08] tracking-[-1.5px] text-ink"
            id="auth-title"
          >
            {title}
          </h1>
          <p className="m-0 text-base leading-[1.75] text-muted">
            {description}
          </p>
          {children}
          <div className="mt-6 border-t border-line pt-[21px] text-center text-sm text-muted">
            {footer}
          </div>
        </section>
        <p className="mt-[26px] font-editorial text-base text-[#8d817b]">
          Less scrolling. <em className="text-crimson">More stories to tell.</em>
        </p>
      </main>
    </div>
  );
}
