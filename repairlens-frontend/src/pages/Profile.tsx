import { FormEvent, useEffect, useState } from "react";
import { Alert, Button, Card, Field, Input, PageHeader, Reveal } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

export default function Profile() {
  const { user, signOut } = useAuth();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  useEffect(() => {
    setName((user?.user_metadata as { full_name?: string } | undefined)?.full_name ?? "");
  }, [user]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (name.trim().length < 2) return setMsg({ tone: "danger", text: "Please enter your name." });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ data: { full_name: name.trim() } });
    if (!error && user) await supabase.from("profiles").update({ full_name: name.trim() }).eq("id", user.id);
    setBusy(false);
    setMsg(error ? { tone: "danger", text: error.message } : { tone: "success", text: "Profile updated." });
  };

  return (
    <Reveal>
      <PageHeader title="Profile & settings" subtitle="Your account details." />
      <Card className="max-w-lg">
        <form onSubmit={save} className="space-y-4">
          <Field label="Email">{(id) => <Input id={id} value={user?.email ?? ""} disabled />}</Field>
          <Field label="Full name">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />}</Field>
          {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
          <div className="flex gap-2">
            <Button type="submit" loading={busy}>Save</Button>
            <Button type="button" variant="ghost" onClick={signOut}>Log out</Button>
          </div>
        </form>
      </Card>
      <p className="mt-6 max-w-lg text-xs text-muted">Your devices, reports and uploads are stored in a private database and are visible only to you.</p>
    </Reveal>
  );
}
