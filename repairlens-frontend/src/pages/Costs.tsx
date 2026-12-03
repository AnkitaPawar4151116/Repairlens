import { FormEvent, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Badge, Button, Card, Field, Input, PageHeader, Reveal, Select, Textarea, money } from "../components/ui";
import { api, errorMessage } from "../lib/api";
import type { CostEstimate, RepairDecision } from "../lib/types";

function EstimateTab({ onUse }: { onUse: (mid: number, currency: string) => void }) {
  const [p] = useSearchParams();
  const [category, setCategory] = useState(p.get("category") ?? "");
  const [device, setDevice] = useState(p.get("device") ?? "");
  const [brand, setBrand] = useState("");
  const [problem, setProblem] = useState(p.get("problem") ?? "");
  const [part, setPart] = useState("");
  const [location, setLocation] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<CostEstimate | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!device.trim() || problem.trim().length < 3) return setError("Please enter the device and the problem.");
    setBusy(true);
    try {
      setRes(
        await api.post<CostEstimate>("/api/estimate-cost", {
          category: category.trim() || "Other",
          device_name: device.trim(),
          brand: brand.trim() || null,
          problem: problem.trim(),
          suspected_component: part.trim() || null,
          location: location.trim() || null,
          currency,
        }),
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Device">{(id) => <Input id={id} value={device} onChange={(e) => setDevice(e.target.value)} placeholder="e.g. Washing Machine" required />}</Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category (optional)">{(id) => <Input id={id} value={category} onChange={(e) => setCategory(e.target.value)} />}</Field>
            <Field label="Brand (optional)">{(id) => <Input id={id} value={brand} onChange={(e) => setBrand(e.target.value)} />}</Field>
          </div>
          <Field label="Problem">{(id) => <Textarea id={id} value={problem} onChange={(e) => setProblem(e.target.value)} maxLength={1000} required />}</Field>
          <Field label="Suspected part (optional)">{(id) => <Input id={id} value={part} onChange={(e) => setPart(e.target.value)} placeholder="e.g. drain pump" />}</Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City or area (optional)">{(id) => <Input id={id} value={location} onChange={(e) => setLocation(e.target.value)} />}</Field>
            <Field label="Currency">
              {(id) => (
                <Select id={id} value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {["INR", "USD", "EUR", "GBP", "AED"].map((c) => <option key={c}>{c}</option>)}
                </Select>
              )}
            </Field>
          </div>
          {error && <Alert tone="danger">{error}</Alert>}
          <Button type="submit" loading={busy}>Estimate cost</Button>
        </form>
      </Card>

      <div>
        {!res && <p className="text-sm text-muted">Your indicative range will appear here. It is a rough guide from general knowledge, never a quote.</p>}
        {res && (
          <Card className="shadow-glow">
            <Badge tone="warning">Indicative estimate</Badge>
            <p className="mt-3 font-display text-3xl font-semibold">{money(res.total_low, res.currency)} <span className="text-muted">to</span> {money(res.total_high, res.currency)}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-surface p-3"><p className="text-xs text-muted">Parts</p>{money(res.parts_low, res.currency)} to {money(res.parts_high, res.currency)}</div>
              <div className="rounded-xl bg-surface p-3"><p className="text-xs text-muted">Labour</p>{money(res.labour_low, res.currency)} to {money(res.labour_high, res.currency)}</div>
            </div>
            {res.confidence_note && <p className="mt-4 text-sm text-ink/90">{res.confidence_note}</p>}
            {res.factors.length > 0 && (<><p className="mb-1 mt-4 text-sm font-medium">What changes the price</p><ul className="list-disc space-y-1 pl-5 text-sm text-muted">{res.factors.map((f) => <li key={f}>{f}</li>)}</ul></>)}
            {res.assumptions.length > 0 && (<><p className="mb-1 mt-4 text-sm font-medium">Assumptions</p><ul className="list-disc space-y-1 pl-5 text-sm text-muted">{res.assumptions.map((f) => <li key={f}>{f}</li>)}</ul></>)}
            <p className="mt-4 text-xs text-muted">{res.disclaimer}</p>
            <Button variant="ghost" size="sm" className="mt-4" onClick={() => onUse((res.total_low + res.total_high) / 2, res.currency)}>
              Use the midpoint in Repair vs Replace
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}

function DecisionTab({ presetCost, presetCurrency }: { presetCost: string; presetCurrency: string }) {
  const [p] = useSearchParams();
  const [device, setDevice] = useState(p.get("device") ?? "");
  const [age, setAge] = useState("");
  const [repair, setRepair] = useState(presetCost);
  const [replace, setReplace] = useState("");
  const [warranty, setWarranty] = useState(false);
  const [prev, setPrev] = useState("0");
  const [condition, setCondition] = useState("");
  const [currency, setCurrency] = useState(presetCurrency);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<RepairDecision | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!device.trim()) return setError("Please enter the device.");
    if (!(Number(repair) > 0) || !(Number(replace) > 0)) return setError("Enter both the repair cost and the replacement cost (greater than zero).");
    setBusy(true);
    try {
      setRes(
        await api.post<RepairDecision>("/api/repair-decision", {
          device_name: device.trim(),
          age_years: age === "" ? null : Number(age),
          repair_cost: Number(repair),
          replacement_cost: Number(replace),
          warranty_active: warranty,
          previous_repairs: Number(prev) || 0,
          condition: condition || null,
          currency,
        }),
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const tone = res?.verdict === "repair" ? "success" : res?.verdict === "replace" ? "danger" : "warning";
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Device" hint="Use the device type (for example Refrigerator) so a typical lifespan can be assumed.">
            {(id) => <Input id={id} value={device} onChange={(e) => setDevice(e.target.value)} required />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Age in years">{(id) => <Input id={id} type="number" min={0} step="0.5" value={age} onChange={(e) => setAge(e.target.value)} />}</Field>
            <Field label="Earlier repairs">{(id) => <Input id={id} type="number" min={0} max={50} value={prev} onChange={(e) => setPrev(e.target.value)} />}</Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Repair cost">{(id) => <Input id={id} type="number" min={1} value={repair} onChange={(e) => setRepair(e.target.value)} required />}</Field>
            <Field label="New one costs">{(id) => <Input id={id} type="number" min={1} value={replace} onChange={(e) => setReplace(e.target.value)} required />}</Field>
            <Field label="Currency">
              {(id) => <Select id={id} value={currency} onChange={(e) => setCurrency(e.target.value)}>{["INR", "USD", "EUR", "GBP", "AED"].map((c) => <option key={c}>{c}</option>)}</Select>}
            </Field>
          </div>
          <Field label="Overall condition">
            {(id) => (
              <Select id={id} value={condition} onChange={(e) => setCondition(e.target.value)}>
                <option value="">Not sure</option><option value="good">Good</option><option value="fair">Fair</option><option value="poor">Poor</option>
              </Select>
            )}
          </Field>
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={warranty} onChange={(e) => setWarranty(e.target.checked)} className="h-4 w-4 accent-primary" /> Still under warranty
          </label>
          {error && <Alert tone="danger">{error}</Alert>}
          <Button type="submit" loading={busy}>Compare</Button>
        </form>
      </Card>

      <div>
        {!res && <p className="text-sm text-muted">Enter the costs and we will compare repair with replacement. The reasoning is shown step by step.</p>}
        {res && (
          <Card className="shadow-glow">
            <Badge tone={tone}>{res.verdict.replace(/_/g, " ")}</Badge>
            <h2 className="mt-3 text-xl font-semibold">{res.headline}</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-surface p-3"><p className="text-xs text-muted">Repair</p>{money(res.repair_cost, res.currency)}</div>
              <div className="rounded-xl bg-surface p-3"><p className="text-xs text-muted">Replace</p>{money(res.replacement_cost, res.currency)}</div>
            </div>
            <p className="mb-1 mt-4 text-sm font-medium">Why</p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink/90">{res.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            {res.missing_information.length > 0 && <div className="mt-4"><Alert tone="info">Adding {res.missing_information.join(" and ")} would make this more reliable.</Alert></div>}
            <p className="mb-1 mt-4 text-sm font-medium">Assumptions</p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted">{res.assumptions.map((r) => <li key={r}>{r}</li>)}</ul>
            <p className="mt-4 text-xs text-muted">{res.note}</p>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function Costs() {
  const [tab, setTab] = useState<"estimate" | "decide">("estimate");
  const [preset, setPreset] = useState({ cost: "", currency: "INR" });
  return (
    <Reveal>
      <PageHeader title="Cost & decision" subtitle="Estimate a repair, then decide whether it is worth it." />
      <div role="tablist" className="mb-6 inline-flex rounded-xl border border-white/10 bg-surface p-1">
        {([["estimate", "Repair cost estimate"], ["decide", "Repair vs replace"]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 text-sm transition ${tab === k ? "bg-primary/20 text-primary" : "text-muted hover:text-ink"}`}>{label}</button>
        ))}
      </div>
      {tab === "estimate" ? (
        <EstimateTab onUse={(mid, currency) => { setPreset({ cost: String(Math.round(mid)), currency }); setTab("decide"); }} />
      ) : (
        <DecisionTab key={preset.cost} presetCost={preset.cost} presetCurrency={preset.currency} />
      )}
    </Reveal>
  );
}
