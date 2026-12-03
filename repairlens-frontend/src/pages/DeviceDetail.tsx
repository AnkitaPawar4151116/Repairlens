import { Bot, Calculator, ScanLine, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Badge, Button, Card, EmptyState, ErrorBox, LinkButton, PageHeader, Reveal, Spinner, money, shortDate } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { api, errorMessage } from "../lib/api";
import type { Device, Diagnosis, Reminder, RepairRecord } from "../lib/types";

export default function DeviceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const device = useApi<Device>(`/api/devices/${id}`);
  const diagnoses = useApi<Diagnosis[]>(`/api/diagnoses?device_id=${id}`);
  const repairs = useApi<RepairRecord[]>(`/api/repair-history?device_id=${id}`);
  const reminders = useApi<Reminder[]>(`/api/reminders?device_id=${id}`);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    try {
      await api.del(`/api/devices/${id}`);
      navigate("/app/devices");
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  if (device.loading) return <Spinner />;
  if (device.error || !device.data) return <ErrorBox message={device.error ?? "Device not found."} onRetry={device.reload} />;
  const d = device.data;

  return (
    <Reveal>
      <PageHeader
        title={d.device_name}
        subtitle={[d.brand, d.model, d.category].filter(Boolean).join(" · ")}
        actions={
          <div className="flex flex-wrap gap-2">
            <LinkButton to={`/app/diagnose?device=${d.id}`}><ScanLine className="h-4 w-4" aria-hidden /> Diagnose a problem</LinkButton>
            <LinkButton to={`/app/assistant?device=${d.id}`} variant="ghost"><Bot className="h-4 w-4" aria-hidden /> Ask assistant</LinkButton>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <p className="text-xs uppercase tracking-wide text-muted">Purchased</p>
          <p className="mt-1 font-medium">{shortDate(d.purchase_date)}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-muted">Warranty</p>
          <p className="mt-1">
            {d.warranty_status === "active" ? <Badge tone="success">Under warranty</Badge> : d.warranty_status === "expired" ? <Badge tone="muted">Expired</Badge> : <Badge tone="muted">Not recorded</Badge>}
            {d.warranty_expiry && <span className="ml-2 text-sm text-muted">until {shortDate(d.warranty_expiry)}</span>}
          </p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-muted">Repairs recorded</p>
          <p className="mt-1 font-medium">{repairs.data?.length ?? "-"}</p>
        </Card>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Diagnosis reports</h2>
      {diagnoses.loading && <Spinner />}
      {diagnoses.error && <ErrorBox message={diagnoses.error} onRetry={diagnoses.reload} />}
      {diagnoses.data && diagnoses.data.length === 0 && (
        <EmptyState icon={<ScanLine className="h-6 w-6" />} title="No diagnoses yet" text="Describe a problem and RepairLens will analyse it." action={<LinkButton to={`/app/diagnose?device=${d.id}`}>Diagnose now</LinkButton>} />
      )}
      <div className="space-y-3">
        {diagnoses.data?.map((x) => (
          <Link key={x.id} to={`/app/diagnoses/${x.id}`} className="glass block p-4 transition hover:border-primary/40">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate font-medium">{x.ai_result?.problem_summary ?? x.symptoms}</p>
              <Badge tone={x.status === "completed" ? "success" : x.status === "failed" ? "danger" : "info"}>{x.status}</Badge>
            </div>
            <p className="mt-1 text-xs text-muted">{shortDate(x.created_at)}</p>
          </Link>
        ))}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Repair history</h2>
      {repairs.data && repairs.data.length === 0 && (
        <p className="text-sm text-muted">No repairs recorded. Add one from <Link to="/app/records" className="text-primary hover:underline">Repairs & Reminders</Link>.</p>
      )}
      <div className="space-y-2">
        {repairs.data?.map((r) => (
          <Card key={r.id} className="!p-4">
            <p className="text-sm">{r.repair_details}</p>
            <p className="mt-1 text-xs text-muted">{shortDate(r.repair_date)} · {money(r.actual_cost)}</p>
          </Card>
        ))}
      </div>

      {reminders.data && reminders.data.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-lg font-semibold">Maintenance reminders</h2>
          <div className="space-y-2">
            {reminders.data.map((r) => (
              <Card key={r.id} className="!p-4">
                <p className={`text-sm ${r.done ? "text-muted line-through" : ""}`}>{r.title}</p>
                <p className="mt-1 text-xs text-muted">Due {shortDate(r.due_date)}</p>
              </Card>
            ))}
          </div>
        </>
      )}

      <div className="mt-10 border-t border-white/10 pt-6">
        <div className="flex flex-wrap gap-2">
          <LinkButton to={`/app/costs?device=${encodeURIComponent(d.device_name)}&category=${encodeURIComponent(d.category)}`} variant="ghost">
            <Calculator className="h-4 w-4" aria-hidden /> Estimate a repair cost
          </LinkButton>
          {!confirming ? (
            <Button variant="danger" onClick={() => setConfirming(true)}><Trash2 className="h-4 w-4" aria-hidden /> Delete device</Button>
          ) : (
            <>
              <Button variant="danger" onClick={remove}>Yes, delete it and its history</Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>Keep it</Button>
            </>
          )}
        </div>
        {error && <div className="mt-3"><ErrorBox message={error} /></div>}
      </div>
    </Reveal>
  );
}
