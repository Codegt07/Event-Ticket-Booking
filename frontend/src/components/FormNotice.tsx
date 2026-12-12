type FormNoticeProps = {
  message: string;
  variant: "error" | "success";
  className?: string;
};

export function FormNotice({
  message,
  variant,
  className = "my-[22px]",
}: FormNoticeProps) {
  return (
    <p
      className={`${className} border px-3 py-[11px] text-sm leading-6 ${
        variant === "error"
          ? "border-[#efc7cc] bg-[#fff5f6] text-[#912235]"
          : "border-[#cce5d5] bg-[#f3fbf5] text-[#23613c]"
      }`}
      role={variant === "error" ? "alert" : "status"}
    >
      {message}
    </p>
  );
}
