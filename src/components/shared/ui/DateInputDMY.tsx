"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/cn";

export interface DateInputDMYProps {
  id?: string;
  value: string;
  onChange: (isoDate: string) => void;
  "aria-label"?: string;
  className?: string;
}

function isoToDmy(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return "";
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function dmyToIso(dmy: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dmy.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900) {
    return null;
  }
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function DateInputDMY({
  id,
  value,
  onChange,
  "aria-label": ariaLabel,
  className,
}: DateInputDMYProps) {
  const [text, setText] = useState(() => isoToDmy(value));
  const pickerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setText(isoToDmy(value));
  }, [value]);

  function handleTextChange(raw: string) {
    // Auto-format digits into DD/MM/YYYY
    const digits = raw.replace(/\D/g, "").slice(0, 8);
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    setText(formatted);

    if (formatted === "") {
      onChange("");
      return;
    }
    const iso = dmyToIso(formatted);
    if (iso) {
      onChange(iso);
    }
  }

  return (
    <div className={cn("relative flex items-center", className)}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        value={text}
        onChange={(e) => handleTextChange(e.target.value)}
        placeholder="dd/mm/aaaa"
        aria-label={ariaLabel}
        className="border-border bg-card text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-primary/20 w-full rounded-xl border py-2 pr-9 pl-3 text-sm tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none"
      />
      <button
        type="button"
        onClick={() => pickerRef.current?.showPicker?.()}
        aria-label="Abrir calendario"
        className="text-muted-foreground hover:text-foreground absolute right-2 cursor-pointer p-1 transition-colors"
      >
        <Calendar className="h-4 w-4" strokeWidth={1.85} />
      </button>
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pointer-events-none absolute right-0 bottom-0 h-0 w-0 opacity-0"
      />
    </div>
  );
}
