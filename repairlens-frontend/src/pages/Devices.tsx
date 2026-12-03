import { Plus, Smartphone } from "lucide-react";
import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import DevicePicker, { DeviceFields, emptyDevice } from "../components/DevicePicker";
import { Alert, Badge, Button, Card, EmptyState, ErrorBox, Field, Input, PageHeader, Reveal, Select, Spinner, shortDate } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { api, errorMessage } from "../lib/api";
import type { Category, Device } from "../lib/types";

export default function Devices() {
  const devices = useApi<Device[]>("/api/devices");
  const cats = useApi<{ categories: Category[] }>("/api/categories");
  const [adding, setAdding] = useState(false);
  const [fields, setFields] = useState<DeviceFields>(emptyDevice);
  const [purchase, setPurchase] = useState("");
  const [warranty, setWarranty] = useState("unknown");
  const [expiry, setExpiry] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fields.category || !fields.device_name.trim()) return setError("Please choose a category and a device.");
    setBusy(true);
    try {
      await api.post("/api/devices", {
        category: fields.category,
        device_name: fields.device_name.trim(),
        brand: fields.brand.trim() || null,
        model: fields.model.trim() || null,
        purchase_date: purchase || null,
        warranty_status: warranty,
        warranty_expiry: warranty === "active" && expiry ? expiry : null,
      });
      setFields(emptyDevice);
      setPurchase("");
      setWarranty("unknown");
      setExpiry("");
      setAdding(false);
      devices.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Reveal>
      <PageHeader
        title="My devices"
        subtitle="Your health wallet: every device, its warranty and its history."
        actions={!adding && <Button onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden /> Add device</Button>}
      />

      {adding && (
        <Card className="mb-6">
          <h2 className="mb-4 text-lg font-semibold">Add a device</h2>
          {cats.loading && <Spinner />}
          {cats.error && <ErrorBox message={cats.error} onRetry={cats.reload} />}
          {cats.data && (
            <form onSubmit={save} className="space-y-4">
              <DevicePicker categories={cats.data.categories} value={fields} onChange={setFields} />
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Purchase date (optional)">
                  {(id) => <Input id={id} type="date" value={purchase} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setPurchase(e.target.value)} />}
                </Field>
                <Field label="Warranty">
                  {(id) => (
                    <Select id={id} value={warranty} onChange={(e) => setWarranty(e.target.value)}>
                      <option value="unknown">Not sure</option>
                      <option value="active">Under warranty</option>
                      <option value="expired">Expired</option>
                    </Select>
                  )}
                </Field>
                {warranty === "active" && (
                  <Field label="Warranty ends (optional)">
                    {(id) => <Input id={id} type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />}
                  </Field>
                )}
              </div>
              {error && <Alert tone="danger">{error}</Alert>}
              <div className="flex gap-2">
                <Button type="submit" loading={busy}>Save device</Button>
                <Button type="button" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {devices.loading && <Spinner label="Loading devices" />}
      {devices.error && <ErrorBox message={devices.error} onRetry={devices.reload} />}
      {devices.data && devices.data.length === 0 && !adding && (
        <EmptyState
          icon={<Smartphone className="h-6 w-6" />}
          title="No devices yet"
          text="Add your fridge, phone or laptop to keep its warranty, repairs and reminders together."
          action={<Button onClick={() => setAdding(true)}>Add your first device</Button>}
        />
      )}
      {devices.data && devices.data.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {devices.data.map((d) => (
            <Link key={d.id} to={`/app/devices/${d.id}`} className="glass block p-5 transition hover:border-primary/40 hover:shadow-glow">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">{d.device_name}</h3>
                  <p className="truncate text-sm text-muted">{[d.brand, d.model].filter(Boolean).join(" ") || d.category}</p>
                </div>
                {d.warranty_status === "active" && <Badge tone="success">Under warranty</Badge>}
                {d.warranty_status === "expired" && <Badge tone="muted">Warranty ended</Badge>}
              </div>
              <p className="mt-3 text-xs text-muted">Added {shortDate(d.created_at)}</p>
            </Link>
          ))}
        </div>
      )}
    </Reveal>
  );
}
