import { Field, Input, Select } from "./ui";
import type { Category } from "../lib/types";

export interface DeviceFields {
  category: string;
  device_name: string;
  brand: string;
  model: string;
}

export const emptyDevice: DeviceFields = { category: "", device_name: "", brand: "", model: "" };

/** Category -> device type (or custom name) -> brand and model. Shared by Devices and Diagnose. */
export default function DevicePicker({
  categories,
  value,
  onChange,
}: {
  categories: Category[];
  value: DeviceFields;
  onChange: (v: DeviceFields) => void;
}) {
  const cat = categories.find((c) => c.name === value.category);
  const isListed = !!cat && cat.devices.includes(value.device_name);
  const customMode = !!value.category && !isListed && value.device_name !== "" ? true : false;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Category">
        {(id) => (
          <Select id={id} value={value.category} onChange={(e) => onChange({ ...value, category: e.target.value, device_name: "" })} required>
            <option value="">Choose a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Device">
        {(id) => (
          <Select
            id={id}
            value={isListed ? value.device_name : customMode ? "__custom" : ""}
            onChange={(e) => onChange({ ...value, device_name: e.target.value === "__custom" ? " " : e.target.value })}
            disabled={!cat}
            required
          >
            <option value="">{cat ? "Choose a device" : "Pick a category first"}</option>
            {cat?.devices.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
            {cat && <option value="__custom">My device is not listed</option>}
          </Select>
        )}
      </Field>
      {(customMode || value.device_name === " ") && (
        <div className="sm:col-span-2">
          <Field label="Name your device" hint="For example: Induction cooktop, Air fryer, Drone.">
            {(id) => <Input id={id} value={value.device_name.trimStart()} onChange={(e) => onChange({ ...value, device_name: e.target.value || " " })} maxLength={120} />}
          </Field>
        </div>
      )}
      <Field label="Brand (optional)">
        {(id) => <Input id={id} value={value.brand} onChange={(e) => onChange({ ...value, brand: e.target.value })} maxLength={80} />}
      </Field>
      <Field label="Model (optional)">
        {(id) => <Input id={id} value={value.model} onChange={(e) => onChange({ ...value, model: e.target.value })} maxLength={80} />}
      </Field>
    </div>
  );
}
