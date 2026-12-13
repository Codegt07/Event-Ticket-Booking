import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AuthFormShell } from "../components/AuthFormShell";
import { FormField } from "../components/FormField";
import { FormNotice } from "../components/FormNotice";
import { SubmitButton } from "../components/SubmitButton";
import { postJson } from "../lib/api";
import { getUserRole } from "../lib/auth";

type RegisterResponse = {
  token: string;
  user: {
    role: "admin" | "user";
  };
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const accessToken = window.localStorage.getItem("moment.accessToken");
  const userRole = getUserRole(accessToken);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [error, setError] = useState<string | null>(null);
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
      const result = await postJson<RegisterResponse>("/api/auth/register", {
        name,
        email,
        password,
        role,
      });
      window.localStorage.setItem("moment.accessToken", result.token);
      navigate(result.user.role === "admin" ? "/admin" : "/events", {
        replace: true,
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to create your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFormShell
      eyebrow="Make a little room for more"
      title="Create your account."
      description="A few details now, and you’ll be closer to your next unforgettable moment."
      visualImage="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=90"
      visualEyebrow="YOUR PEOPLE, YOUR NEXT STORY"
      visualTitle="Find the moments that bring us together."
      visualCopy="Discover live music, theatre, sport and fresh ideas worth sharing."
      footer={
        <>
          Already have an account?{" "}
          <Link
            className="font-bold text-crimson no-underline hover:underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
            to="/login"
          >
            Log in
          </Link>
        </>
      }
    >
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
          id="name"
          label="Full name"
          compact
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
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
        <div className="auth-compact-role grid gap-1 xl:gap-2">
          <label
            className="text-xs font-semibold text-ink xl:text-sm"
            htmlFor="role"
          >
            Account type
          </label>
          <select
            className="auth-compact-role-control min-h-10 w-full rounded-sm border border-[#ddd6d2] bg-white px-3 text-sm text-ink outline-none transition focus:border-crimson focus:ring-4 focus:ring-crimson-wash xl:min-h-12 xl:text-base"
            id="role"
            value={role}
            onChange={(event) => {
              const selectedRole = event.target.value;
              if (selectedRole === "user" || selectedRole === "admin") {
                setRole(selectedRole);
              }
            }}
          >
            <option value="user">Customer</option>
            <option value="admin">Admin (event organizer)</option>
          </select>
        </div>
        <FormField
          id="password"
          label="Password"
          compact
          type="password"
          autoComplete="new-password"
          minLength={6}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <p className="auth-compact-note -mt-1 m-0 text-[11px] leading-4 text-muted xl:-mt-[11px] xl:text-[13px]">
          Use at least 6 characters.
        </p>
        <SubmitButton compact loading={loading} loadingLabel="Creating account...">
          Create account
        </SubmitButton>
      </form>
    </AuthFormShell>
  );
}
