import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { postJson } from "../lib/api";
import { AuthFormShell } from "../components/AuthFormShell";
import { FormField } from "../components/FormField";
import { FormNotice } from "../components/FormNotice";
import { SubmitButton } from "../components/SubmitButton";

type LoginResponse = {
  token: string;
  user: {
    name: string;
    role: "admin" | "user";
  };
};

function getRouteNotice(state: unknown) {
  if (
    typeof state === "object" &&
    state !== null &&
    "notice" in state &&
    typeof state.notice === "string"
  ) {
    return state.notice;
  }
  return null;
}

export default function LoginPage() {
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(() => getRouteNotice(location.state));
  const [userRole, setUserRole] = useState<"admin" | "user" | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setUserRole(null);
    setLoading(true);

    try {
      const result = await postJson<LoginResponse>("/api/auth/login", {
        email,
        password,
      });
      window.localStorage.setItem("moment.accessToken", result.token);
      setUserRole(result.user.role);
      setSuccess(`Welcome back, ${result.user.name}.`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to log in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFormShell
      eyebrow="Your next moment awaits"
      title="Welcome back."
      description="Sign in to pick up where your next great night out begins."
      footer={
        <>
          New to Moment?{" "}
          <Link
            className="font-bold text-crimson no-underline hover:underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
            to="/register"
          >
            Create an account
          </Link>
        </>
      }
    >
      {success && <FormNotice message={success} variant="success" />}
      {success && userRole === "admin" && (
        <Link
          className="mt-4 inline-flex text-sm font-bold text-crimson no-underline hover:underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
          to="/admin"
        >
          Open admin event management
        </Link>
      )}
      {error && <FormNotice message={error} variant="error" />}
      <form className="mt-[30px] grid gap-[18px]" onSubmit={handleSubmit}>
        <FormField
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <SubmitButton loading={loading} loadingLabel="Signing in...">
          Log in
        </SubmitButton>
      </form>
    </AuthFormShell>
  );
}
