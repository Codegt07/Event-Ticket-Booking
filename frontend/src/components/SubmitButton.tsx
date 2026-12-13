import type { ReactNode } from "react";

type SubmitButtonProps = {
  children: ReactNode;
  loading: boolean;
  loadingLabel: string;
  compact?: boolean;
};

export function SubmitButton({
  children,
  loading,
  loadingLabel,
  compact = false,
}: SubmitButtonProps) {
  return (
    <button
      className={`mt-1 flex items-center justify-between rounded-sm border-0 bg-crimson text-left font-bold text-white transition hover:-translate-y-px hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:cursor-wait disabled:opacity-75 ${
        compact
          ? "auth-compact-submit min-h-10 px-4 text-sm xl:min-h-[51px] xl:px-[17px] xl:text-[15px]"
          : "min-h-[51px] px-[17px] text-[15px]"
      }`}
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
