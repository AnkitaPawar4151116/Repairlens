import { Camera, ImagePlus, X } from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import DevicePicker, { DeviceFields, emptyDevice } from "../components/DevicePicker";
import { Alert, Button, Card, ErrorBox, Field, Input, PageHeader, Reveal, Select, Spinner, Textarea } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { api, errorMessage } from "../lib/api";
import type { Category, Device } from "../lib/types";

const MAX_IMAGES = 3;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function Diagnose() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const devices = useApi<Device[]>("/api/devices");
  const cats = useApi<{ categories: Category[] }>("/api/categories");

  const [deviceId, setDeviceId] = useState<string>(params.get("device") ?? "");
  const [fields, setFields] = useState<DeviceFields>(emptyDevice);
  const [saveDevice, setSaveDevice] = useState(true);
  const [age, setAge] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    setError(null);
    const next = [...files];
    for (const f of Array.from(list)) {
      if (!TYPES.includes(f.type)) return setError(`"${f.name}" is not a JPG, PNG or WebP image.`);
      if (f.size > MAX_BYTES) return setError(`"${f.name}" is larger than 5 MB.`);
      if (next.length >= MAX_IMAGES) return setError(`You can add up to ${MAX_IMAGES} photos.`);
      next.push(f);
    }
    setFiles(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!deviceId && (!fields.category || !fields.device_name.trim())) return setError("Please choose the device first.");
    if (symptoms.trim().length < 5) return setError("Please describe what is happening (at least a few words).");
    setBusy(true);
    try {
      let useId = deviceId;
      if (!useId && saveDevice) {
        const d = await api.post<Device>("/api/devices", {
          category: fields.category,
          device_name: fields.device_name.trim(),
          brand: fields.brand.trim() || null,
          model: fields.model.trim() || null,
          warranty_status: "unknown",
        });
        useId = d.id;
      }
      const form = new FormData();
      form.append("symptoms", symptoms.trim());
      if (useId) form.append("device_id", useId);
      else {
        form.append("category", fields.category);
        form.append("device_name", fields.device_name.trim());
        form.append("brand", fields.brand.trim());
        form.append("model", fields.model.trim());
      }
      if (errorCode.trim()) form.append("error_code", errorCode.trim());
      if (age && Number(age) >= 0) form.append("age_years", age);
      files.forEach((f) => form.append("images", f));
      const r = await api.upload<{ id: string }>("/api/diagnose", form);
      navigate(`/app/diagnoses/${r.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (devices.loading || cats.loading) return <Spinner />;
  if (cats.error || !cats.data) return <ErrorBox message={cats.error ?? "Could not load categories."} onRetry={cats.reload} />;

  return (
    <Reveal>
      <PageHeader title="Diagnose a problem" subtitle="Tell us what is wrong. A photo helps but is optional." />
      <form onSubmit={submit} className="space-y-6">
        <Card>
          <h2 className="mb-4 font-semibold">1. Which device?</h2>
          {devices.data && devices.data.length > 0 && (
            <div className="mb-4">
              <Field label="Choose from My Devices">
                {(id) => (
                  <Select id={id} value={deviceId} onChange={(e) => setDeviceId(e.target.value)}>
                    <option value="">Another device (enter details below)</option>
                    {devices.data!.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.device_name} {d.brand ? `· ${d.brand}` : ""}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          )}
          {!deviceId && (
            <>
              <DevicePicker categories={cats.data.categories} value={fields} onChange={setFields} />
              <label className="mt-4 flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" checked={saveDevice} onChange={(e) => setSaveDevice(e.target.checked)} className="h-4 w-4 accent-primary" />
                Save this device to My Devices
              </label>
            </>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 font-semibold">2. What is happening?</h2>
          <div className="space-y-4">
            <Field label="Symptoms" hint="What does it do, or not do? When did it start?">
              {(id) => <Textarea id={id} value={symptoms} onChange={(e) => setSymptoms(e.target.value)} maxLength={2000} placeholder="e.g. The washing machine stops mid-cycle and water stays in the drum." required />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Error code (optional)">
                {(id) => <Input id={id} value={errorCode} onChange={(e) => setErrorCode(e.target.value)} maxLength={80} placeholder="e.g. E21" />}
              </Field>
              <Field label="Device age in years (optional)">
                {(id) => <Input id={id} type="number" min={0} max={60} step="0.5" value={age} onChange={(e) => setAge(e.target.value)} />}
              </Field>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 font-semibold">3. Add photos (optional)</h2>
          <p className="mb-4 text-sm text-muted">Up to {MAX_IMAGES} photos, 5 MB each. Show the device, the damaged part or the error screen.</p>
          <div className="flex flex-wrap gap-3">
            {previews.map((src, i) => (
              <div key={src} className="relative h-24 w-24 overflow-hidden rounded-xl border border-white/10">
                <img src={src} alt={`Upload ${i + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setFiles(files.filter((_, j) => j !== i))}
                  className="absolute right-1 top-1 rounded-full bg-bg/80 p-1 text-ink hover:bg-danger"
                  aria-label={`Remove photo ${i + 1}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {files.length < MAX_IMAGES && (
              <>
                <button type="button" onClick={() => fileInput.current?.click()} className="grid h-24 w-24 place-items-center rounded-xl border border-dashed border-primary/40 text-xs text-primary transition hover:bg-primary/10">
                  <span className="flex flex-col items-center gap-1"><ImagePlus className="h-5 w-5" aria-hidden /> Upload</span>
                </button>
                <button type="button" onClick={() => cameraInput.current?.click()} className="grid h-24 w-24 place-items-center rounded-xl border border-dashed border-cyan/40 text-xs text-cyan transition hover:bg-cyan/10">
                  <span className="flex flex-col items-center gap-1"><Camera className="h-5 w-5" aria-hidden /> Camera</span>
                </button>
              </>
            )}
          </div>
          <input ref={fileInput} type="file" accept={TYPES.join(",")} multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        </Card>

        {error && <Alert tone="danger">{error}</Alert>}
        <div className="flex items-center gap-3">
          <Button type="submit" loading={busy}>Start diagnosis</Button>
          <p className="text-xs text-muted">Analysis usually takes 10 to 30 seconds.</p>
        </div>
      </form>
    </Reveal>
  );
}
