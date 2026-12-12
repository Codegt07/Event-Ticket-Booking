import type { ReactNode } from "react";

type SiteShellProps = {
  children: ReactNode;
};

export function SiteShell({ children }: SiteShellProps) {
  return (
    <div className="mx-auto w-[calc(100%-4rem)] max-w-[90rem] max-[1020px]:w-[calc(100%-2.5rem)] max-[1020px]:max-w-[51.25rem] max-[700px]:w-[calc(100%-2rem)] max-[700px]:max-w-[33.75rem]">
      {children}
    </div>
  );
}
