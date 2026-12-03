import { FileText, Upload } from "lucide-react";
import { FormEvent, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Badge, Button, Card, EmptyState, ErrorBox, Field, Input, PageHeader, Reveal, Spinner, money, shortDate } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { api, errorMessage } from "../lib/api";
import type { Quotation, QuotationAnalysis } from "../lib/types";

const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX = 8 * 1024 * 1024;

function Result({ a }: { a: QuotationAnalysis }) {
  const cur = a.currency && a.currency.length === 3 ? a.currency.toUpperCase() : "INR";
  if (!a.readable) return <Alert tone="warning">{a.summary || "We could not read this document. Try a clearer photo or the original PDF."}</Alert>;
  return (
    <div className="space-y-5">
      {a.summary && <p className="text-sm text-ink/90">{a.summary}</p>}
      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface text-xs uppercase text-muted">
            <tr><th className="p-3">Item</th><th className="p-3">Type</th><th className="p-3 text-right">Amount</th></tr>
          </thead>
          <tbody>
            {a.line_items.map((i, n) => (
              <tr key={n} className="border-t border-white/5">
                <td className="p-3">{i.description}{i.quantity > 1 ? ` x${i.quantity}` : ""}</td>
                <td className="p-3"><Badge tone={i.kind === "part" ? "info" : i.kind === "labour" ? "success" : "muted"}>{i.kind}</Badge></td>
                <td className="p-3 text-right">{money(i.amount, cur)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 sm:grid-cols-4 text-sm">
        {[["Parts", a.parts_total], ["Labour", a.labour_total], ["Other", a.other_total], ["Sum of lines", a.computed_total]].map(([l, v]) => (
          <div key={l as string} className="rounded-xl bg-surface p-3"><p className="text-xs text-muted">{l}</p>{money(v as number, cur)}</div>
        ))}
      </div>
      {a.stated_total !== null && <p className="text-sm">Printed total: <strong>{money(a.stated_total, cur)}</strong></p>}
      {a.total_check && <Alert tone="info">{a.total_check}</Alert>}
      {a.estimate_comparison && <Alert tone="info">{a.estimate_comparison}</Alert>}
      {a.flagged_items.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold">Worth verifying</h3>
          <ul className="space-y-2">{a.flagged_items.map((f, i) => <li key={i} className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm"><strong>{f.item}</strong>{f.reason ? `: ${f.reason}` : ""}</li>)}</ul>
        </div>
      )}
      {(a.unclear_items.length > 0 || a.missing_details.length > 0) && (
        <div>
          <h3 className="mb-2 font-semibold">Unclear or missing</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">{[...a.unclear_items, ...a.missing_details].map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {a.questions_for_technician.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold">Questions you can ask the technician</h3>
          <ul className="list-decimal space-y-1 pl-5 text-sm text-ink/90">{a.questions_for_technician.map((q) => <li key={q}>{q}</li>)}</ul>
        </div>
      )}
      <p className="text-xs text-muted">{a.disclaimer} A price difference alone never proves a technician is wrong or dishonest.</p>
    </div>
  );
}

export default function Quotations() {
  const [params] = useSearchParams();
  const list = useApi<Quotation[]>("/api/quotations");
  const [file, setFile] = useState<File | null>(null);
  const [low, setLow] = useState("");
  const [high, setHigh] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<QuotationAnalysis | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const pick = (f: File | undefined) => {
    setError(null);
    if (!f) return;
    if (!TYPES.includes(f.type)) return setError("Please choose a PDF, JPG, PNG or WebP file.");
    if (f.size > MAX) return setError("That file is larger than 8 MB.");
    setFile(f);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return setError("Please choose a quotation file first.");
    if (low && high && Number(low) > Number(high)) return setError("The range minimum must not be higher than the maximum.");
    setBusy(true);
    setError(null);
    setCurrent(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const dx = params.get("diagnosis");
      if (dx) form.append("diagnosis_id", dx);
      if (low && high) {
        form.append("estimate_low", low);
        form.append("estimate_high", high);
      }
      const q = await api.upload<Quotation>("/api/quotations/analyze", form);
      setCurrent(q.analysis);
      setFile(null);
      list.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Reveal>
      <PageHeader title="Quotation analyzer" subtitle="Upload a technician's quote to understand it before you approve it." />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-primary/40 p-8 text-sm text-primary transition hover:bg-primary/10"
          >
            <Upload className="h-6 w-6" aria-hidden />
            {file ? file.name : "Choose a PDF or photo of the quotation"}
            <span className="text-xs text-muted">PDF, JPG, PNG or WebP, up to 8 MB</span>
          </button>
          <input ref={input} type="file" accept={TYPES.join(",")} hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your estimate: minimum (optional)" hint="From the Cost estimator. Used only to compare.">{(id) => <Input id={id} type="number" min={0} value={low} onChange={(e) => setLow(e.target.value)} />}</Field>
            <Field label="Your estimate: maximum (optional)">{(id) => <Input id={id} type="number" min={0} value={high} onChange={(e) => setHigh(e.target.value)} />}</Field>
          </div>
          {error && <Alert tone="danger">{error}</Alert>}
          <Button type="submit" loading={busy}>Analyze quotation</Button>
          {busy && <p className="text-xs text-muted">Reading the document. This can take up to a minute.</p>}
        </form>
      </Card>

      {current && (
        <Card className="mt-6 shadow-glow">
          <h2 className="mb-4 text-lg font-semibold">Analysis</h2>
          <Result a={current} />
        </Card>
      )}

      <h2 className="mb-3 mt-10 text-lg font-semibold">Past quotations</h2>
      {list.loading && <Spinner />}
      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {list.data && list.data.length === 0 && <EmptyState icon={<FileText className="h-6 w-6" />} title="No quotations yet" text="Analyses you run are saved here." />}
      <div className="space-y-3">
        {list.data?.map((q) => (
          <details key={q.id} className="glass p-4">
            <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              <span>{q.analysis.vendor || "Quotation"} · {shortDate(q.created_at)}</span>
              <span className="font-medium">{money(q.total_cost, q.analysis.currency?.length === 3 ? q.analysis.currency.toUpperCase() : "INR")}</span>
            </summary>
            <div className="mt-4"><Result a={q.analysis} /></div>
          </details>
        ))}
      </div>
    </Reveal>
  );
}
