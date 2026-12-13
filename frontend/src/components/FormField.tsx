import type { InputHTMLAttributes } from "react";

type FormFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: string;
  compact?: boolean;
};

export function FormField({
  id,
  label,
  compact = false,
  ...inputProps
}: FormFieldProps) {
  return (
    <div
      className={`grid ${compact ? "auth-compact-field gap-1 xl:gap-2" : "gap-2"}`}
    >
      <label
        className={`font-semibold text-ink ${compact ? "text-xs xl:text-sm" : "text-sm"}`}
        htmlFor={id}
      >
        {label}
      </label>
      <input
        className={`w-full rounded-sm border border-[#ddd6d2] bg-white px-3 text-ink outline-none transition focus:border-crimson focus:ring-4 focus:ring-crimson-wash ${
          compact
            ? "min-h-10 text-sm xl:min-h-12 xl:text-base"
            : "min-h-12 text-base"
        }`}
        id={id}
        {...inputProps}
      />
    </div>
  );
}
