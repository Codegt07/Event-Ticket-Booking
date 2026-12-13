import type { ReactNode } from "react";
import { Link } from "react-router-dom";

type AuthFormShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  visualImage: string;
  visualEyebrow: string;
  visualTitle: string;
  visualCopy: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthFormShell({
  eyebrow,
  title,
  description,
  visualImage,
  visualEyebrow,
  visualTitle,
  visualCopy,
  children,
  footer,
}: AuthFormShellProps) {
  return (
    <div className="auth-shell min-h-screen bg-[#fffdfa] xl:grid xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <aside
        className="auth-shell-aside relative flex h-[76px] min-h-[76px] flex-col justify-center overflow-hidden bg-ink px-5 py-3 text-white xl:h-auto xl:min-h-screen xl:justify-between xl:px-[9%] xl:py-10"
        aria-label="A good night starts with a moment"
      >
        <img
          className="absolute inset-0 size-full object-cover"
          src={visualImage}
          alt=""
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1b1012]/90 via-[#1b1012]/38 to-[#1b1012]/20" />
        <Link
          className="relative z-10 inline-flex w-fit items-center gap-2.5 text-white no-underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-white"
          to="/"
          aria-label="Moment home"
        >
          <span
            className="grid size-[35px] place-items-center rounded-full bg-white pb-[3px] pr-[2px] font-editorial text-xl font-bold tracking-[-2px] text-crimson"
            aria-hidden="true"
          >
            m.
          </span>
          <span className="text-[19px] font-bold tracking-[-1px] xl:text-[21px]">
            moment
          </span>
          <span className="auth-shell-tagline ml-auto text-right text-[9px] font-bold tracking-[1px] text-white/75 uppercase xl:hidden">
            {visualEyebrow}
          </span>
        </Link>

        <div className="relative z-10 mt-12 hidden max-w-[570px] xl:mt-auto xl:mb-[10vh] xl:block">
          <p className="mb-4 text-xs font-bold tracking-[2px] text-white/75 uppercase">
            {visualEyebrow}
          </p>
          <h2 className="m-0 max-w-[540px] font-editorial text-[clamp(34px,5vw,66px)] leading-[1.04] tracking-[-1.8px] text-white">
            {visualTitle}
          </h2>
          <p className="mt-5 mb-0 max-w-[430px] text-[15px] leading-7 text-white/80 sm:text-base">
            {visualCopy}
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            {["Live music", "Theatre", "Sport", "Ideas & culture"].map(
              (category) => (
                <span
                  className="rounded-full border border-white/35 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm"
                  key={category}
                >
                  {category}
                </span>
              )
            )}
          </div>
        </div>
        <p className="relative z-10 mt-8 mb-0 hidden text-[11px] font-bold tracking-[1.7px] text-white/65 uppercase xl:mt-0 xl:block">
          Less scrolling. More stories to tell.
        </p>
      </aside>

      <div className="auth-shell-column flex min-h-[calc(100svh-76px)] flex-col px-4 sm:px-7 xl:min-h-screen xl:px-[10%]">
        <header className="auth-shell-header flex h-11 items-center justify-end xl:h-[92px]">
          <Link
            className="inline-flex items-center gap-2 text-xs font-semibold text-muted no-underline transition hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft xl:gap-[9px] xl:text-sm"
            to="/"
          >
            <span aria-hidden="true">←</span> Back to Moment
          </Link>
        </header>

        <main className="auth-shell-main flex flex-1 items-start justify-center py-2 sm:py-3 xl:items-center xl:py-6">
          <section
            className="w-full max-w-[450px]"
            aria-labelledby="auth-title"
          >
            <p className="m-0 text-[10px] font-bold tracking-[1.4px] text-crimson uppercase xl:text-xs xl:tracking-[1.65px]">
              {eyebrow}
            </p>
            <h1
              className="auth-shell-title mt-1 mb-1 font-editorial text-[32px] leading-[1.03] tracking-[-1px] text-ink xl:mt-3 xl:mb-2 xl:text-[44px] xl:leading-[1.04] xl:tracking-[-1.4px]"
              id="auth-title"
            >
              {title}
            </h1>
            <p className="auth-shell-description m-0 text-[12px] leading-4 text-muted xl:text-base xl:leading-7">
              {description}
            </p>
            {children}
            <div className="auth-shell-footer mt-3 border-t border-line pt-3 text-center text-xs text-muted xl:mt-7 xl:pt-5 xl:text-sm">
              {footer}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
