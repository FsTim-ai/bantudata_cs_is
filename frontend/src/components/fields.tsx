import { Check, ChevronDown, CircleAlert, Minus, Plus, Search } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useController, useFormContext } from "react-hook-form";
import type { FormValues } from "../lib/form";
import { PROVINCES } from "../lib/options";
import { Sheet } from "./overlay";

type Name = keyof FormValues;
type Option = readonly [value: string, label: string];

function useFieldMeta(name: Name, hint?: ReactNode) {
  const {
    register,
    formState: { errors },
  } = useFormContext<FormValues>();
  const error = errors[name]?.message as string | undefined;
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined;
  return { register, error, describedBy };
}

function Hint({ name, children }: { name: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={`${name}-hint`} className="mb-2 text-sm text-muted">
      {children}
    </p>
  );
}

function ErrorText({ name, error }: { name: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={`${name}-error`} role="alert" className="mt-1.5 flex animate-rise items-start gap-1.5 text-sm font-semibold text-danger-ink">
      <CircleAlert aria-hidden="true" size={17} className="mt-0.5 shrink-0" />
      {error}
    </p>
  );
}

interface FieldProps {
  name: Name;
  label: string;
  hint?: ReactNode;
  optional?: boolean;
}

function Caption({ label, optional }: { label: string; optional?: boolean }) {
  return (
    <>
      {label}
      {optional && <span className="font-medium text-muted"> (opsional)</span>}
    </>
  );
}

export function TextField(
  props: FieldProps & { type?: string; inputMode?: "numeric"; multiline?: boolean; placeholder?: string; prefix?: string },
) {
  const { name, hint, type = "text", inputMode, multiline, placeholder, prefix } = props;
  const { register, error, describedBy } = useFieldMeta(name, hint);
  const shared = {
    id: name,
    placeholder,
    autoComplete: "off",
    enterKeyHint: "next" as const,
    "aria-invalid": !!error,
    "aria-describedby": describedBy,
    ...register(name),
  };
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-bold">
        <Caption {...props} />
      </label>
      <Hint name={name}>{hint}</Hint>
      {multiline ? (
        <textarea rows={3} className="input" {...shared} />
      ) : (
        <div className="relative">
          {prefix && (
            <span aria-hidden="true" className="absolute inset-y-0 left-3.5 flex items-center font-bold text-muted">
              {prefix}
            </span>
          )}
          <input type={type} inputMode={inputMode} className={`input ${prefix ? "!pl-11" : ""}`} {...shared} />
        </div>
      )}
      <ErrorText name={name} error={error} />
    </div>
  );
}

/** A number with large minus/plus buttons; it can still be typed. */
export function CountField(props: FieldProps & { min: number; max: number }) {
  const { name, hint, min, max } = props;
  const { error, describedBy } = useFieldMeta(name, hint);
  const { field } = useController<FormValues>({ name });
  const value = field.value as string;
  const step = (delta: number) => {
    const next = value === "" ? Math.max(min, 1) : Number(value) + delta;
    if (Number.isFinite(next)) field.onChange(String(Math.min(max, Math.max(min, next))));
  };
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-bold">
        <Caption {...props} />
      </label>
      <Hint name={name}>{hint}</Hint>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`Kurangi ${props.label.toLowerCase()}`} className="btn-secondary !w-14 !px-0" onClick={() => step(-1)}>
          <Minus aria-hidden="true" size={20} />
        </button>
        <input
          id={name}
          ref={field.ref}
          inputMode="numeric"
          autoComplete="off"
          className="input !w-24 text-center !text-lg font-bold"
          aria-invalid={!!error}
          aria-describedby={describedBy}
          value={value}
          onChange={(e) => field.onChange(e.target.value)}
          onBlur={field.onBlur}
        />
        <button type="button" aria-label={`Tambah ${props.label.toLowerCase()}`} className="btn-secondary !w-14 !px-0" onClick={() => step(1)}>
          <Plus aria-hidden="true" size={20} />
        </button>
      </div>
      <ErrorText name={name} error={error} />
    </div>
  );
}

export function SelectField(props: FieldProps & { options: readonly Option[] }) {
  const { name, hint, options } = props;
  const { register, error, describedBy } = useFieldMeta(name, hint);
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-bold">
        <Caption {...props} />
      </label>
      <Hint name={name}>{hint}</Hint>
      <div className="relative">
        <select id={name} className="input appearance-none !pr-11" aria-invalid={!!error} aria-describedby={describedBy} {...register(name)}>
          {options.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" size={20} className="pointer-events-none absolute top-3.5 right-3.5 text-muted" />
      </div>
      <ErrorText name={name} error={error} />
    </div>
  );
}

/** Province chooser as a searchable bottom sheet. */
export function ProvinceField() {
  const { error } = useFieldMeta("province");
  const { field } = useController<FormValues>({ name: "province" });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const matches = PROVINCES.filter((p) => p.toLowerCase().includes(query.trim().toLowerCase()));
  const close = () => {
    setOpen(false);
    setQuery("");
    field.onBlur();
  };
  return (
    <div>
      <p id="province-label" className="mb-1.5 font-bold">
        Provinsi
      </p>
      <button
        type="button"
        ref={field.ref}
        aria-haspopup="dialog"
        aria-describedby={error ? "province-error" : undefined}
        aria-labelledby="province-label province-value"
        className={`input flex cursor-pointer items-center justify-between gap-2 text-left ${error ? "!border-danger-ink" : ""}`}
        onClick={() => setOpen(true)}
      >
        <span id="province-value" className={field.value ? "" : "text-muted"}>
          {(field.value as string) || "Pilih provinsi"}
        </span>
        <ChevronDown aria-hidden="true" size={20} className="shrink-0 text-muted" />
      </button>
      <ErrorText name="province" error={error} />
      <Sheet open={open} onClose={close} title="Pilih provinsi">
        <div className="sticky top-0 -mt-4 bg-surface pt-4 pb-2">
          <label htmlFor="cari-provinsi" className="sr-only">
            Cari provinsi
          </label>
          <div className="relative">
            <Search aria-hidden="true" size={19} className="absolute top-3.5 left-3.5 text-muted" />
            <input id="cari-provinsi" className="input !pl-11" placeholder="Ketik nama provinsi" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        <ul className="min-h-[40dvh] pb-2">
          {matches.map((province) => (
            <li key={province}>
              <button
                type="button"
                className="row justify-between rounded-control !px-3"
                onClick={() => {
                  field.onChange(province);
                  close();
                }}
              >
                {province}
                {field.value === province && <Check aria-label="terpilih" size={20} className="text-brand" />}
              </button>
            </li>
          ))}
          {matches.length === 0 && <li className="py-6 text-center text-muted">Tidak ada provinsi yang cocok.</li>}
        </ul>
      </Sheet>
    </div>
  );
}

export function ChoiceField(props: FieldProps & { options: readonly Option[]; multiple?: boolean; columns?: 1 | 2 | 3 }) {
  const { name, hint, options, multiple, columns } = props;
  const { register, error, describedBy } = useFieldMeta(name, hint);
  const layout = columns ? { 1: "grid gap-2", 2: "grid grid-cols-2 gap-2", 3: "grid grid-cols-3 gap-2" }[columns] : "flex flex-wrap gap-2";
  return (
    <fieldset aria-describedby={describedBy}>
      <legend className="mb-1.5 font-bold">
        <Caption {...props} />
      </legend>
      <Hint name={name}>{hint}</Hint>
      <div className={layout}>
        {options.map(([value, text]) => (
          <label
            key={value}
            className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-control border-2 border-line bg-surface px-3 py-2 text-[0.95rem] leading-snug font-semibold transition active:scale-[0.98] has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-3 has-focus-visible:outline-warn ${
              columns === 3 ? "justify-center text-center" : ""
            }`}
          >
            <input type={multiple ? "checkbox" : "radio"} value={value} className="size-4.5 shrink-0 accent-brand" {...register(name)} />
            {text}
          </label>
        ))}
      </div>
      <ErrorText name={name} error={error} />
    </fieldset>
  );
}
