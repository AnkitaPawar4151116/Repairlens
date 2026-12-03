import { Bell, Bot, FileText, ScanLine, Smartphone, Stethoscope, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge, Card, EmptyState, ErrorBox, LinkButton, PageHeader, Reveal, Spinner, shortDate } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import type { Device, Diagnosis, Reminder, RepairRecord } from "../lib/types";

const ACTIONS = [
  { to: "/app/diagnose", label: "Scan & diagnose", icon: ScanLine },
  { to: "/app/quotations", label: "Analyze a quotation", icon: FileText },
  { to: "/app/devices", label: "View my devices", icon: Smartphone },
  { to: "/app/assistant", label: "Ask the assistant", icon: Bot },
];

export default function Dashboard() {
  const { displayName } = useAuth();
  const devices = useApi<Device[]>("/api/devices");
  const diagnoses = useApi<Diagnosis[]>("/api/diagnoses");
  const repairs = useApi<RepairRecord[]>("/api/repair-history");
  const reminders = useApi<Reminder[]>("/api/reminders");

  const loading = devices.loading || diagnoses.loading || repairs.loading || reminders.loading;
  const error = devices.error || diagnoses.error || repairs.error || reminders.error;
  const reload = () => {
    devices.reload();
    diagnoses.reload();
    repairs.reload();
    reminders.reload();
  };

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = (reminders.data ?? []).filter((r) => !r.done && r.due_date >= today).slice(0, 4);
  const overdue = (reminders.data ?? []).filter((r) => !r.done && r.due_date < today).length;
  const isNew = devices.data?.length === 0 && diagnoses.data?.length === 0;

  const stats = [
    { label: "Devices", value: devices.data?.length, icon: Smartphone },
    { label: "Diagnosis reports", value: diagnoses.data?.length, icon: Stethoscope },
    { label: "Repairs recorded", value: repairs.data?.length, icon: Wrench },
    { label: "Upcoming reminders", value: upcoming.length, icon: Bell },
  ];

  return (
    <Reveal>
      <PageHeader title={`Welcome, ${displayName}`} subtitle="Your device health control center." />
      {loading && <Spinner label="Loading your dashboard" />}
      {error && <ErrorBox message={error} onRetry={reload} />}

      {!loading && !error && (
        <>
          {isNew ? (
            <EmptyState
              icon={<ScanLine className="h-6 w-6" />}
              title="Let's look at your first device"
              text="Describe a problem and optionally add a photo. You will get a ranked list of likely causes and safe next steps."
              action={<LinkButton to="/app/diagnose">Diagnose a problem</LinkButton>}
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {stats.map(({ label, value, icon: Icon }) => (
                <Card key={label}>
                  <Icon className="mb-2 h-4 w-4 text-primary" aria-hidden />
                  <p className="font-display text-3xl font-semibold">{value ?? 0}</p>
                  <p className="text-xs text-muted">{label}</p>
                </Card>
              ))}
            </div>
          )}

          <h2 className="mb-3 mt-8 text-lg font-semibold">Quick actions</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {ACTIONS.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="glass flex flex-col gap-3 p-4 transition hover:border-primary/40 hover:shadow-glow">
                <Icon className="h-5 w-5 text-cyan" aria-hidden />
                <span className="text-sm font-medium">{label}</span>
              </Link>
            ))}
          </div>

          {!isNew && (
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div>
                <h2 className="mb-3 text-lg font-semibold">Recent diagnoses</h2>
                {diagnoses.data && diagnoses.data.length > 0 ? (
                  <div className="space-y-3">
                    {diagnoses.data.slice(0, 4).map((x) => (
                      <Link key={x.id} to={`/app/diagnoses/${x.id}`} className="glass block p-4 transition hover:border-primary/40">
                        <div className="flex items-center justify-between gap-3">
                          <p className="min-w-0 truncate text-sm font-medium">{x.ai_result?.problem_summary ?? x.symptoms}</p>
                          <Badge tone={x.status === "completed" ? "success" : x.status === "failed" ? "danger" : "info"}>{x.status}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted">{shortDate(x.created_at)}</p>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted">No diagnoses yet.</p>
                )}
              </div>
              <div>
                <h2 className="mb-3 text-lg font-semibold">Maintenance</h2>
                {overdue > 0 && <p className="mb-2 text-sm text-warning">{overdue} reminder{overdue > 1 ? "s are" : " is"} overdue.</p>}
                {upcoming.length > 0 ? (
                  <div className="space-y-2">
                    {upcoming.map((r) => (
                      <Card key={r.id} className="!p-4">
                        <p className="text-sm font-medium">{r.title}</p>
                        <p className="text-xs text-muted">Due {shortDate(r.due_date)}</p>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted">
                    Nothing scheduled. <Link to="/app/records" className="text-primary hover:underline">Add a reminder</Link>.
                  </p>
                )}
                {repairs.data && repairs.data.length > 0 && (
                  <>
                    <h2 className="mb-3 mt-6 text-lg font-semibold">Recent repairs</h2>
                    {repairs.data.slice(0, 3).map((r) => (
                      <p key={r.id} className="mb-1.5 truncate text-sm text-muted">{shortDate(r.repair_date)} · {r.repair_details}</p>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </Reveal>
  );
}
