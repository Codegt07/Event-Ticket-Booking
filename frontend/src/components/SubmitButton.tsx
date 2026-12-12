import type { ReactNode } from "react";

type SubmitButtonProps = {
  children: ReactNode;
  loading: boolean;
  loadingLabel: string;
};

export function SubmitButton({
  children,
  loading,
  loadingLabel,
}: SubmitButtonProps) {
  return (
    <button className="auth-submit" type="submit" disabled={loading}>
      {loading ? loadingLabel : children}
      <span aria-hidden="true">↗</span>
    </button>
  );
}
