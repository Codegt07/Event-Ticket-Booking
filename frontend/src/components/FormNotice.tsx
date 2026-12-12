type FormNoticeProps = {
  message: string;
  variant: "error" | "success";
};

export function FormNotice({ message, variant }: FormNoticeProps) {
  return (
    <p
      className={`form-notice form-notice--${variant}`}
      role={variant === "error" ? "alert" : "status"}
    >
      {message}
    </p>
  );
}
