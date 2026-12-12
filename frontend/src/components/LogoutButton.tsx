import { useNavigate } from "react-router-dom";

type LogoutButtonProps = {
  className?: string;
};

export function LogoutButton({ className = "" }: LogoutButtonProps) {
  const navigate = useNavigate();

  function handleLogout() {
    window.localStorage.removeItem("moment.accessToken");
    navigate("/", { replace: true });
  }

  return (
    <button
      className={`cursor-pointer border-0 bg-transparent text-sm font-semibold text-muted transition-colors hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft ${className}`}
      type="button"
      onClick={handleLogout}
    >
      Log out
    </button>
  );
}
