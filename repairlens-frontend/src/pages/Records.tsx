import { Bell, Trash2, Wrench } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Alert, Button, Card, EmptyState, ErrorBox, Field, Input, PageHeader, Reveal, Select, Spinner, money, shortDate } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { api, errorMessage } from "../lib/api";
import type { Device, Reminder, RepairRecord } from "../lib/types";

export default function Records() {
  const devices = useApi<Device[]>("/api/devices");
  const repairs = useApi<RepairRecord[]>("/api/repair-history");
  const reminders = useApi<Reminder[]>("/api/reminders");

  const [rDevice, setRDevice] = useState("");
  const [rDetails, setRDetails] = useState("");
  const [rCost, setRCost] = useState("");
  const [rDate, setRDate] = useState("");
  const [rAvoided, setRAvoided] = useState(true);
  const [mTitle, setMTitle] = useState("");
  const [mDate, setMDate] = useState("");
  const [mDevice, setMDevice] = useState("");
  const [busy, setBusy] = useState<"repair" | "reminder" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const nameOf = (id: string | null) => devices.data?.find((d) => d.id === id)?.device_name ?? "Device";

  const addRepair = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!rDevice) return setError("Choose which device was repaired. Add it in My Devices first if needed.");
    if (rDetails.trim().length < 2) return setError("Please describe the repair.");
    setBusy("repair");
    try {
      await api.post("/api/repair-history", {
        device_id: rDevice,
        repair_details: rDetails.trim(),
        actual_cost: rCost === "" ? null : Number(rCost),
        repair_date: rDate || null,
        avoided_replacement: rAvoided,
      });
      setRDetails(""); setRCost(""); setRDate("");
      repairs.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const addReminder = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!mTitle.trim() || !mDate) return setError("Please enter a title and a due date.");
    setBusy("reminder");
    try {
      await api.post("/api/reminders", { title: mTitle.trim(), due_date: mDate, device_id: mDevice || null });
      setMTitle(""); setMDate(""); setMDevice("");
      reminders.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const toggle = async (r: Reminder) => {
    try {
      await api.put(`/api/reminders/${r.id}`, { done: !r.done });
      reminders.reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  const removeReminder = async (id: string) => {
    try {
      await api.del(`/api/reminders/${id}`);
      reminders.reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const impact = useMemo(() => {
    const list = repairs.data ?? [];
    const avoided = list.filter((r) => r.avoided_replacement).length;
    const spent = list.reduce((s, r) => s + (r.actual_cost ?? 0), 0);
    const byMonth = new Map<string, number>();
    list.forEach((r) => {
      const d = r.repair_date ?? r.created_at.slice(0, 10);
      const k = d.slice(0, 7);
      byMonth.set(k, (byMonth.get(k) ?? 0) + 1);
    });
    const chart = [...byMonth.entries()].sort().map(([month, repairs]) => ({ month, repairs }));
    return { total: list.length, avoided, spent, chart };
  }, [repairs.data]);

  const today = new Date().toISOString().slice(0, 10);
  const loading = devices.loading || repairs.loading || reminders.loading;
  const loadError = devices.error || repairs.error || reminders.error;

  return (
    <Reveal>
      <PageHeader title="Repairs & reminders" subtitle="Your repair history, maintenance reminders and personal repair impact." />
      {loading && <Spinner />}
      {loadError && <ErrorBox message={loadError} onRetry={() => { devices.reload(); repairs.reload(); reminders.reload(); }} />}
      {error && <div className="mb-4"><Alert tone="danger">{error}</Alert></div>}

      {!loading && !loadError && (
        <>
          <h2 className="mb-3 text-lg font-semibold">Your repair impact</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><p className="font-display text-3xl font-semibold">{impact.total}</p><p className="text-xs text-muted">Repairs you have recorded</p></Card>
            <Card><p className="font-display text-3xl font-semibold">{impact.avoided}</p><p className="text-xs text-muted">Devices you say you repaired instead of replacing</p></Card>
            <Card><p className="font-display text-3xl font-semibold">{money(impact.spent)}</p><p className="text-xs text-muted">Total spent on repairs you recorded</p></Card>
          </div>
          {impact.chart.length > 0 && (
            <Card className="mt-4">
              <p className="mb-2 text-sm font-medium">Repairs by month</p>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={impact.chart}>
                    <XAxis dataKey="month" stroke="#A7B7CA" fontSize={11} tickLine={false} />
                    <YAxis allowDecimals={false} stroke="#A7B7CA" fontSize={11} tickLine={false} width={24} />
                    <Tooltip contentStyle={{ background: "#142338", border: "1px solid rgba(255,255,255,.1)", borderRadius: 12 }} />
                    <Bar dataKey="repairs" fill="#68B9FF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
          <p className="mt-3 text-xs text-muted">These counts come from what you record. RepairLens does not estimate e-waste or carbon savings because there is no defensible method for individual devices.</p>

          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Wrench className="h-4 w-4 text-primary" aria-hidden /> Repair history</h2>
              <Card className="mb-4">
                <form onSubmit={addRepair} className="space-y-3">
                  <Field label="Device">
                    {(id) => (
                      <Select id={id} value={rDevice} onChange={(e) => setRDevice(e.target.value)}>
                        <option value="">Choose a device</option>
                        {devices.data?.map((d) => <option key={d.id} value={d.id}>{d.device_name}</option>)}
                      </Select>
                    )}
                  </Field>
                  <Field label="What was repaired?">{(id) => <Input id={id} value={rDetails} onChange={(e) => setRDetails(e.target.value)} maxLength={1000} />}</Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Cost paid">{(id) => <Input id={id} type="number" min={0} value={rCost} onChange={(e) => setRCost(e.target.value)} />}</Field>
                    <Field label="Date">{(id) => <Input id={id} type="date" max={today} value={rDate} onChange={(e) => setRDate(e.target.value)} />}</Field>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-muted">
                    <input type="checkbox" checked={rAvoided} onChange={(e) => setRAvoided(e.target.checked)} className="h-4 w-4 accent-primary" /> I repaired it instead of replacing it
                  </label>
                  <Button type="submit" loading={busy === "repair"}>Save repair</Button>
                </form>
              </Card>
              {repairs.data?.length === 0 && <EmptyState icon={<Wrench className="h-6 w-6" />} title="No repairs recorded" text="Record a repair to build your device history." />}
              <div className="space-y-2">
                {repairs.data?.map((r) => (
                  <Card key={r.id} className="!p-4">
                    <p className="text-sm">{r.repair_details}</p>
                    <p className="mt-1 text-xs text-muted">{nameOf(r.device_id)} · {shortDate(r.repair_date)} · {money(r.actual_cost)}</p>
                  </Card>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Bell className="h-4 w-4 text-primary" aria-hidden /> Maintenance reminders</h2>
              <Card className="mb-4">
                <form onSubmit={addReminder} className="space-y-3">
                  <Field label="Reminder">{(id) => <Input id={id} value={mTitle} onChange={(e) => setMTitle(e.target.value)} placeholder="e.g. Clean washing machine drain filter" maxLength={160} />}</Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Due date">{(id) => <Input id={id} type="date" min={today} value={mDate} onChange={(e) => setMDate(e.target.value)} />}</Field>
                    <Field label="Device (optional)">
                      {(id) => (
                        <Select id={id} value={mDevice} onChange={(e) => setMDevice(e.target.value)}>
                          <option value="">None</option>
                          {devices.data?.map((d) => <option key={d.id} value={d.id}>{d.device_name}</option>)}
                        </Select>
                      )}
                    </Field>
                  </div>
                  <Button type="submit" loading={busy === "reminder"}>Add reminder</Button>
                </form>
              </Card>
              {reminders.data?.length === 0 && <EmptyState icon={<Bell className="h-6 w-6" />} title="No reminders" text="Set one for filter cleaning, descaling or battery checks." />}
              <div className="space-y-2">
                {reminders.data?.map((r) => (
                  <Card key={r.id} className="flex items-center gap-3 !p-4">
                    <input type="checkbox" checked={r.done} onChange={() => toggle(r)} className="h-4 w-4 accent-primary" aria-label={`Mark "${r.title}" as done`} />
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-sm ${r.done ? "text-muted line-through" : ""}`}>{r.title}</p>
                      <p className={`text-xs ${!r.done && r.due_date < today ? "text-warning" : "text-muted"}`}>
                        {!r.done && r.due_date < today ? "Overdue · " : ""}Due {shortDate(r.due_date)}{r.device_id ? ` · ${nameOf(r.device_id)}` : ""}
                      </p>
                    </div>
                    <button onClick={() => removeReminder(r.id)} aria-label="Delete reminder" className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-danger"><Trash2 className="h-4 w-4" /></button>
                  </Card>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </Reveal>
  );
}
