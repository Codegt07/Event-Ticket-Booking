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
    <div className="auth-page">
      <header className="auth-topbar">
        <Link className="brand" to="/" aria-label="Moment home">
          <span className="brand__mark" aria-hidden="true">
            m.
          </span>
          <span className="brand__name">moment</span>
        </Link>
        <Link className="auth-back-link" to="/">
          <span aria-hidden="true">←</span> Back to Moment
        </Link>
      </header>

      <main className="auth-main">
        <section className="auth-card" aria-labelledby="auth-title">
          <p className="eyebrow">{eyebrow}</p>
          <h1 id="auth-title">{title}</h1>
          <p className="auth-card__description">{description}</p>
          {children}
          <div className="auth-card__footer">{footer}</div>
        </section>
        <p className="auth-tagline">
          Less scrolling. <em>More stories to tell.</em>
        </p>
      </main>
    </div>
  );
}
