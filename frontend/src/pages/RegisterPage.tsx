import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthFormShell } from "../components/AuthFormShell";
import { FormField } from "../components/FormField";
import { FormNotice } from "../components/FormNotice";
import { SubmitButton } from "../components/SubmitButton";
import { postJson } from "../lib/api";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await postJson("/api/auth/register", { name, email, password, role });
      navigate("/login", {
        state: { notice: "Account created. Log in to continue." },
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
      {error && <FormNotice message={error} variant="error" />}
      <form className="mt-[30px] grid gap-[18px]" onSubmit={handleSubmit}>
        <FormField
          id="name"
          label="Full name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <FormField
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <div className="grid gap-2">
          <label className="text-sm font-semibold text-ink" htmlFor="role">
            Account type
          </label>
          <select
            className="min-h-12 w-full rounded-sm border border-[#ddd6d2] bg-white px-3 text-base text-ink outline-none transition focus:border-crimson focus:ring-4 focus:ring-crimson-wash"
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
          {role === "admin" && (
            <p className="m-0 text-[13px] leading-5 text-muted">
              Organizers can manage only events they create with this account.
            </p>
          )}
        </div>
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <p className="-mt-[11px] m-0 text-[13px] text-muted">
          Use at least 6 characters.
        </p>
        <SubmitButton loading={loading} loadingLabel="Creating account...">
          Create account
        </SubmitButton>
      </form>
    </AuthFormShell>
  );
}
