import { FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert, Button, Card, Field, Input } from "../components/ui";
import { useAuth } from "../context/AuthContext";

type Mode = "login" | "signup" | "forgot" | "reset";

const COPY: Record<Mode, { title: string; sub: string; cta: string }> = {
  login: { title: "Welcome back", sub: "Log in to your RepairLens workspace.", cta: "Log in" },
  signup: { title: "Create your account", sub: "Free. Your devices and reports stay private to you.", cta: "Create account" },
  forgot: { title: "Reset your password", sub: "We will email you a reset link.", cta: "Send reset link" },
  reset: { title: "Choose a new password", sub: "Use at least 8 characters.", cta: "Update password" },
};

export default function Auth({ mode }: { mode: Mode }) {
  const { session, loading, signIn, signUp, sendReset, setPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPwd] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const c = COPY[mode];

  if (!loading && session && mode !== "reset") {
    return <Navigate to={(location.state as { from?: string } | null)?.from ?? "/app"} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (mode !== "reset" && !/^\S+@\S+\.\S+$/.test(email)) return setError("Please enter a valid email address.");
    if ((mode === "signup" || mode === "reset") && password.length < 8) return setError("Password must be at least 8 characters.");
    if (mode === "signup" && name.trim().length < 2) return setError("Please enter your name.");
    if (mode === "login" && !password) return setError("Please enter your password.");
    setBusy(true);
    try {
      if (mode === "login") {
        await signIn(email, password);
        navigate("/app");
      } else if (mode === "signup") {
        const r = await signUp(email, password, name.trim());
        if (r.needsConfirmation) setInfo("Account created. Check your email and click the confirmation link, then log in.");
        else navigate("/app");
      } else if (mode === "forgot") {
        await sendReset(email);
        setInfo("If that email has an account, a reset link is on its way.");
      } else {
        await setPassword(password);
        setInfo("Password updated. Taking you to your dashboard...");
        setTimeout(() => navigate("/app"), 1200);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md px-4 py-14 sm:py-20">
      <Card className="w-full p-6 sm:p-8">
        <h1 className="text-2xl font-semibold">{c.title}</h1>
        <p className="mt-1 text-sm text-muted">{c.sub}</p>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {mode === "signup" && (
            <Field label="Full name">
              {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />}
            </Field>
          )}
          {mode !== "reset" && (
            <Field label="Email">
              {(id) => <Input id={id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />}
            </Field>
          )}
          {mode !== "forgot" && (
            <Field label={mode === "reset" ? "New password" : "Password"}>
              {(id) => (
                <Input
                  id={id}
                  type="password"
                  value={password}
                  onChange={(e) => setPwd(e.target.value)}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                />
              )}
            </Field>
          )}
          {error && <Alert tone="danger">{error}</Alert>}
          {info && <Alert tone="success">{info}</Alert>}
          <Button type="submit" loading={busy} className="w-full">
            {c.cta}
          </Button>
        </form>
        <div className="mt-5 space-y-1.5 text-center text-sm text-muted">
          {mode === "login" && (
            <>
              <p><Link to="/forgot-password" className="text-primary hover:underline">Forgot your password?</Link></p>
              <p>New here? <Link to="/signup" className="text-primary hover:underline">Create an account</Link></p>
            </>
          )}
          {mode === "signup" && <p>Already registered? <Link to="/login" className="text-primary hover:underline">Log in</Link></p>}
          {(mode === "forgot" || mode === "reset") && <p><Link to="/login" className="text-primary hover:underline">Back to log in</Link></p>}
        </div>
      </Card>
    </div>
  );
}
