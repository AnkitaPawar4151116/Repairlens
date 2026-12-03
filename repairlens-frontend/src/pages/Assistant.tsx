import { Send } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Button, Card, Input, PageHeader, Reveal, Spinner } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { api, errorMessage } from "../lib/api";
import type { ChatMessage } from "../lib/types";

const STARTERS = [
  "What should I check first, safely?",
  "Explain the likely cause in simple words.",
  "How do I know if I need a technician?",
];

export default function Assistant() {
  const [params] = useSearchParams();
  const diagnosisId = params.get("diagnosis");
  const deviceId = params.get("device");
  const qs = diagnosisId ? `?diagnosis_id=${diagnosisId}` : deviceId ? `?device_id=${deviceId}` : "";
  const history = useApi<ChatMessage[]>(`/api/assistant/history${qs}`);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (history.data) setMessages(history.data);
  }, [history.data]);
  useEffect(() => {
    // Braces matter: an effect must return nothing or a cleanup function, never a value.
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  const send = async (content: string) => {
    const msg = content.trim();
    if (!msg || busy) return;
    setError(null);
    setFollowUps([]);
    setMessages((m) => [...m, { role: "user", content: msg }]);
    setText("");
    setBusy(true);
    try {
      const r = await api.post<{ reply: string; follow_up_questions: string[] }>("/api/assistant/chat", {
        message: msg,
        diagnosis_id: diagnosisId,
        device_id: deviceId,
      });
      setMessages((m) => [...m, { role: "assistant", content: r.reply }]);
      setFollowUps(r.follow_up_questions);
    } catch (e) {
      setError(errorMessage(e));
      setMessages((m) => m.slice(0, -1));
      setText(msg);
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(text);
  };

  const context = diagnosisId ? "Using your diagnosis report as context." : deviceId ? "Using your saved device as context." : "General chat. Open it from a report or device for better answers.";

  return (
    <Reveal>
      <PageHeader title="Repair assistant" subtitle={context} />
      <Card className="flex h-[65vh] flex-col !p-0">
        <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
          {history.loading && <Spinner />}
          {!history.loading && messages.length === 0 && (
            <div className="grid h-full place-items-center text-center">
              <div>
                <p className="mb-4 text-sm text-muted">Ask about a fault, a safe check, or what a term means.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {STARTERS.map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs text-primary hover:bg-primary/20">{s}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={m.id ?? i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-primary/20 text-ink" : "bg-surface text-ink/90"}`}>{m.content}</div>
            </div>
          ))}
          {busy && <p className="text-sm text-muted">Thinking...</p>}
          {followUps.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {followUps.map((q) => (
                <button key={q} onClick={() => setText(q)} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-muted hover:text-ink">{q}</button>
              ))}
            </div>
          )}
          <div ref={end} />
        </div>
        {error && <div className="px-4 pb-2"><Alert tone="danger">{error}</Alert></div>}
        <form onSubmit={onSubmit} className="flex gap-2 border-t border-white/10 p-3">
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your question" maxLength={2000} aria-label="Your message" />
          <Button type="submit" loading={busy} aria-label="Send"><Send className="h-4 w-4" aria-hidden /></Button>
        </form>
      </Card>
      <p className="mt-3 text-xs text-muted">The assistant gives guidance, not certainty. It will not walk you through mains-voltage, gas, refrigerant or battery repairs.</p>
    </Reveal>
  );
}
