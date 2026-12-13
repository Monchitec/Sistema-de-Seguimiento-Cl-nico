"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Pencil } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SuggestInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: readonly string[];
  placeholder?: string;
  customOptionLabel?: string;
  className?: string;
}

export function SuggestInput({
  id,
  value,
  onChange,
  suggestions,
  placeholder,
  customOptionLabel,
  className,
}: SuggestInputProps) {
  const [open, setOpen] = useState(false);
  const [isCustomMode, setIsCustomMode] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  const query = value.trim().toLowerCase();
  const filtered =
    !customOptionLabel && query
      ? suggestions.filter((s) => s.toLowerCase().includes(query))
      : suggestions;
  const listToShow = filtered.length > 0 ? filtered : suggestions;

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <input
        ref={inputRef}
        id={id}
        type="text"
        readOnly={Boolean(customOptionLabel) && !isCustomMode}
        value={value}
        onClick={() => {
          if (customOptionLabel && !isCustomMode) {
            setOpen((prev) => !prev);
          }
        }}
        onFocus={() => {
          if (!customOptionLabel || !isCustomMode) {
            setOpen(true);
          }
        }}
        onChange={(e) => {
          onChange(e.target.value);
          if (!customOptionLabel) setOpen(true);
        }}
        placeholder={isCustomMode ? "Escribir aquí..." : placeholder}
        className={cn(
          "w-full rounded-xl border py-2 pr-8 pl-3 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none",
          isCustomMode
            ? "border-primary bg-primary-soft/25 text-foreground placeholder:text-primary/60 focus-visible:ring-primary/25"
            : "border-border bg-card text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-primary/20",
          customOptionLabel && !isCustomMode && "cursor-pointer",
        )}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Mostrar opciones"
        onClick={() => setOpen((prev) => !prev)}
        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer p-1 transition-colors"
      >
        <ChevronDown
          className={cn(
            "h-4 w-4 transition-transform duration-150",
            open && "rotate-180",
          )}
          strokeWidth={1.85}
        />
      </button>

      {open && listToShow.length > 0 ? (
        <div className="border-border bg-surface animate-fade-up absolute right-0 left-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border p-1 shadow-lg">
          {listToShow.map((item) => {
            const isSelected = value.trim().toLowerCase() === item.toLowerCase();
            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setIsCustomMode(false);
                  onChange(item);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full cursor-pointer items-center rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors",
                  isSelected
                    ? "bg-primary-soft text-primary font-bold"
                    : "text-foreground hover:bg-muted",
                )}
              >
                {item}
              </button>
            );
          })}
          {customOptionLabel ? (
            <button
              type="button"
              onClick={() => {
                setIsCustomMode(true);
                setOpen(false);
                onChange("");
                window.setTimeout(() => inputRef.current?.focus(), 0);
              }}
              className="border-border text-primary hover:bg-primary-soft/60 mt-1 flex w-full cursor-pointer items-center gap-1.5 rounded-lg border-t px-2.5 pt-2 pb-1.5 text-left text-xs font-bold transition-colors"
            >
              <Pencil className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>{customOptionLabel}</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
