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
    <button
      className="mt-1 flex min-h-[51px] items-center justify-between rounded-sm border-0 bg-crimson px-[17px] text-left text-[15px] font-bold text-white transition hover:-translate-y-px hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:cursor-wait disabled:opacity-75"
      type="submit"
      disabled={loading}
    >
      {loading ? loadingLabel : children}
      <span className="text-[17px] font-normal" aria-hidden="true">
        ↗
      </span>
    </button>
  );
}
