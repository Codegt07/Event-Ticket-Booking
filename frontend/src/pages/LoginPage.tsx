import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { postJson } from "../lib/api";
import { AuthFormShell } from "../components/AuthFormShell";
import { FormField } from "../components/FormField";
import { FormNotice } from "../components/FormNotice";
import { SubmitButton } from "../components/SubmitButton";
import { getUserRole } from "../lib/auth";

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
  const navigate = useNavigate();
  const accessToken = window.localStorage.getItem("moment.accessToken");
  const userRole = getUserRole(accessToken);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const success = getRouteNotice(location.state);
  const [loading, setLoading] = useState(false);

  if (userRole) {
    return (
      <Navigate
        to={userRole === "admin" ? "/admin" : "/events"}
        replace
      />
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await postJson<LoginResponse>("/api/auth/login", {
        email,
        password,
      });
      window.localStorage.setItem("moment.accessToken", result.token);
      navigate(result.user.role === "admin" ? "/admin" : "/events", {
        replace: true,
      });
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
      visualImage="https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=1400&q=90"
      visualEyebrow="LIVE MOMENTS, RIGHT AHEAD"
      visualTitle="Make tonight a story worth telling."
      visualCopy="Find the shows, ideas and shared moments you’ll be glad you made time for."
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
      {success && (
        <FormNotice
          className="my-2 xl:my-[22px]"
          message={success}
          variant="success"
        />
      )}
      {error && (
        <FormNotice
          className="my-2 xl:my-[22px]"
          message={error}
          variant="error"
        />
      )}
      <form
        className="auth-compact-form mt-3 grid gap-2 xl:mt-[30px] xl:gap-[18px]"
        onSubmit={handleSubmit}
      >
        <FormField
          id="email"
          label="Email address"
          compact
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormField
          id="password"
          label="Password"
          compact
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <SubmitButton compact loading={loading} loadingLabel="Signing in...">
          Log in
        </SubmitButton>
      </form>
    </AuthFormShell>
  );
}
