import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Bot, Calculator, FileText, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Badge, Button, Card, ConfidenceBar, ErrorBox, LinkButton, PageHeader, Reveal, Spinner } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { useDiagnosisPolling } from "../hooks/useDiagnosisPolling";
import type { Diagnosis, SafetyLevel } from "../lib/types";

const STAGES = ["Reading your description", "Inspecting the photos", "Weighing possible causes", "Checking safety guidance", "Writing your report"];

function Scanner({ status }: { status: string }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, STAGES.length - 1)), 4500);
    return () => clearInterval(t);
  }, []);
  return (
    <Card className="mx-auto max-w-lg py-10 text-center shadow-glow">
      <div className="relative mx-auto mb-6 grid h-32 w-32 place-items-center overflow-hidden rounded-3xl border border-primary/30 bg-surface">
        <motion.div
          className="h-16 w-16 rounded-full border-4 border-primary/70 border-t-transparent"
          animate={reduce ? undefined : { rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
        />
        {!reduce && <div className="pointer-events-none absolute inset-x-0 h-0.5 animate-scan bg-gradient-to-r from-transparent via-cyan to-transparent" />}
      </div>
      <h2 className="text-lg font-semibold">{status === "pending" ? "Getting ready" : "Analysing your device"}</h2>
      <AnimatePresence mode="wait">
        <motion.p key={i} className="mt-1 text-sm text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status">
          {STAGES[i]}...
        </motion.p>
      </AnimatePresence>
      <p className="mt-6 text-xs text-muted">You can leave this page. The report will be saved in your Dashboard.</p>
    </Card>
  );
}

const safetyBadge = (s: SafetyLevel) =>
  s === "basic" ? <Badge tone="success">Safe external check</Badge> : s === "caution" ? <Badge tone="warning">Take care</Badge> : <Badge tone="danger">Professional only</Badge>;

export default function DiagnosisReport() {
  const { id } = useParams();
  const [attempt, setAttempt] = useState(0);
  const initial = useApi<Diagnosis>(`/api/diagnoses/${id}?a=${attempt}`);
  const needsPolling = !!initial.data && (initial.data.status === "pending" || initial.data.status === "processing");
  const poll = useDiagnosisPolling(id, needsPolling);
  const full = useApi<Diagnosis>(poll.status === "completed" && needsPolling ? `/api/diagnoses/${id}?done=1` : null);

  const diagnosis = full.data ?? initial.data;

  if (initial.loading && !initial.data) return <Spinner label="Loading report" />;
  if (initial.error || !diagnosis) return <ErrorBox message={initial.error ?? "Report not found."} onRetry={initial.reload} />;

  const status = needsPolling && poll.status !== "pending" ? poll.status : diagnosis.status;
  const inProgress = (status === "pending" || status === "processing") && !poll.timedOut && !poll.error;

  if (poll.timedOut)
    return (
      <Alert tone="warning">
        <p>This is taking longer than expected. Your report may still finish.</p>
        <div className="mt-3 flex gap-2">
          <Button size="sm" onClick={() => window.location.reload()}>Check again</Button>
          <LinkButton to="/app/diagnose" variant="ghost">Start over</LinkButton>
        </div>
      </Alert>
    );
  if (poll.error || status === "failed")
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <Alert tone="danger">{poll.error ?? diagnosis.error ?? "The diagnosis failed."}</Alert>
        <div className="flex gap-2">
          <LinkButton to="/app/diagnose">Try again</LinkButton>
          <Button variant="ghost" onClick={() => setAttempt((n) => n + 1)}>Reload</Button>
        </div>
      </div>
    );
  if (inProgress || (status === "completed" && !diagnosis.ai_result && full.loading)) return <Scanner status={status} />;

  const r = diagnosis.ai_result;
  if (!r) return <ErrorBox message="This report has no result yet." onRetry={initial.reload} />;
  const ctx = diagnosis.request_context ?? {};
  const device = ctx.device_name || r.device_identification.device;

  return (
    <Reveal>
      <PageHeader title={r.problem_summary} subtitle={[device, ctx.brand, ctx.model].filter(Boolean).join(" · ")} />

      {(r.professional_help_required || r.safety_warnings.length > 0) && (
        <div className="mb-5 space-y-3">
          {r.professional_help_required && (
            <Alert tone="danger">
              <p className="flex items-center gap-2 font-medium"><ShieldAlert className="h-4 w-4" aria-hidden /> Please involve a qualified technician for this problem.</p>
            </Alert>
          )}
          {r.safety_warnings.length > 0 && (
            <Alert tone="warning">
              <ul className="list-disc space-y-1 pl-4">{r.safety_warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </Alert>
          )}
        </div>
      )}

      {diagnosis.image_urls && diagnosis.image_urls.length > 0 && (
        <div className="mb-5 flex gap-3 overflow-x-auto">
          {diagnosis.image_urls.map((u, i) => (
            <img key={u} src={u} alt={`Your photo ${i + 1}`} className="h-28 w-28 shrink-0 rounded-xl border border-white/10 object-cover" />
          ))}
        </div>
      )}

      {(r.visual_findings.directly_visible.length > 0 || r.visual_findings.may_be_inferred.length > 0 || r.visual_findings.cannot_be_confirmed.length > 0) && (
        <>
          <h2 className="mb-3 text-lg font-semibold">What the photos show</h2>
          <div className="mb-6 grid gap-3 md:grid-cols-3">
            {[
              ["Directly visible", r.visual_findings.directly_visible, "success"],
              ["May be inferred", r.visual_findings.may_be_inferred, "warning"],
              ["Cannot be confirmed from a photo", r.visual_findings.cannot_be_confirmed, "muted"],
            ].map(([title, items, tone]) => (
              <Card key={title as string} className="!p-4">
                <Badge tone={tone as "success" | "warning" | "muted"}>{title as string}</Badge>
                <ul className="mt-3 list-disc space-y-1 pl-4 text-sm text-ink/90">
                  {(items as string[]).length ? (items as string[]).map((x) => <li key={x}>{x}</li>) : <li className="list-none text-muted">Nothing noted</li>}
                </ul>
              </Card>
            ))}
          </div>
        </>
      )}

      <h2 className="mb-1 text-lg font-semibold">Possible causes, most likely first</h2>
      <p className="mb-3 text-xs text-muted">Confidence bars are the AI's own rough estimates, not measured probabilities. None of these is confirmed.</p>
      <div className="space-y-3">
        {r.possible_causes.map((c, i) => (
          <Card key={c.cause} className="!p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="font-semibold"><span className="mr-2 text-muted">{i + 1}.</span>{c.cause}</h3>
              <ConfidenceBar value={c.confidence} />
            </div>
            {c.explanation && <p className="mt-2 text-sm text-ink/90">{c.explanation}</p>}
            {c.evidence.length > 0 && (
              <p className="mt-2 text-xs text-muted">Based on: {c.evidence.join(" · ")}</p>
            )}
          </Card>
        ))}
      </div>

      {r.recommended_actions.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-lg font-semibold">What to do next</h2>
          <div className="space-y-2">
            {r.recommended_actions.map((a) => (
              <Card key={a.action} className="!p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm">{a.action}</p>
                  {safetyBadge(a.safety_level)}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {r.follow_up_questions.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-lg font-semibold">Questions that would sharpen this</h2>
          <ul className="mb-3 list-disc space-y-1 pl-5 text-sm text-ink/90">{r.follow_up_questions.map((q) => <li key={q}>{q}</li>)}</ul>
        </>
      )}

      {r.limitations.length > 0 && (
        <Card className="mt-8 !p-4">
          <p className="mb-2 flex items-center gap-2 text-sm font-medium"><AlertTriangle className="h-4 w-4 text-warning" aria-hidden /> Limits of this report</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">{r.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
        </Card>
      )}

      <div className="mt-8 flex flex-wrap gap-3 border-t border-white/10 pt-6">
        <LinkButton to={`/app/assistant?diagnosis=${diagnosis.id}`}><Bot className="h-4 w-4" aria-hidden /> Discuss with the assistant</LinkButton>
        <LinkButton
          to={`/app/costs?device=${encodeURIComponent(device ?? "")}&category=${encodeURIComponent(ctx.category ?? "")}&problem=${encodeURIComponent(r.problem_summary)}`}
          variant="ghost"
        >
          <Calculator className="h-4 w-4" aria-hidden /> Estimate the cost
        </LinkButton>
        <LinkButton to={`/app/quotations?diagnosis=${diagnosis.id}`} variant="ghost"><FileText className="h-4 w-4" aria-hidden /> Check a quotation</LinkButton>
        <Link to="/app/diagnose" className="self-center text-sm text-muted hover:text-ink">New diagnosis</Link>
      </div>
    </Reveal>
  );
}
