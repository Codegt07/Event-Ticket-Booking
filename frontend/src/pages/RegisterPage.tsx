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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await postJson("/api/auth/register", { name, email, password });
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
