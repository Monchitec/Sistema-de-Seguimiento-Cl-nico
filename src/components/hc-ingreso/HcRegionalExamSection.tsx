"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/shared/ui/Button";
import {
  DEFAULT_REGIONAL_EXAM,
  type HcIngresoRecord,
  type HcRegionalExam,
} from "@/types/hcIngreso";

export interface HcRegionalExamSectionProps {
  regionalExam: HcRegionalExam;
  onChange: (updater: (prev: HcIngresoRecord) => HcIngresoRecord) => void;
}

interface RegionalFieldDef {
  key: keyof HcRegionalExam;
  label: string;
}

interface RegionalGroupDef {
  letter: string;
  title: string;
  fields: readonly RegionalFieldDef[];
}

const REGIONAL_GROUPS: readonly RegionalGroupDef[] = [
  {
    letter: "a)",
    title: "PIEL, TCSC Y FANERAS",
    fields: [
      { key: "skin", label: "PIEL" },
      { key: "tcsc", label: "TCSC" },
      { key: "mucosa", label: "MUCOSAS" },
      { key: "lymphatic", label: "SISTEMA LINFÁTICO" },
      { key: "osteomuscular", label: "OSTEOMUSCULAR" },
    ],
  },
  {
    letter: "b)",
    title: "CABEZA",
    fields: [
      { key: "cranium", label: "CRÁNEO" },
      { key: "eyes", label: "OJOS" },
      { key: "nose", label: "NARIZ" },
      { key: "ears", label: "OÍDO" },
      { key: "mouth", label: "BOCA" },
      { key: "oropharynx", label: "OROFARINGE" },
    ],
  },
  {
    letter: "c)",
    title: "TÓRAX Y PULMONES",
    fields: [
      { key: "thoraxInspection", label: "INSPECCIÓN" },
      { key: "thoraxPercussion", label: "PERCUSIÓN" },
      { key: "thoraxAuscultation", label: "AUSCULTACIÓN" },
    ],
  },
  {
    letter: "d)",
    title: "APARATO CARDIOVASCULAR",
    fields: [
      { key: "cardioInspection", label: "INSPECCIÓN" },
      { key: "cardioAuscultation", label: "AUSCULTACIÓN" },
    ],
  },
  {
    letter: "e)",
    title: "ABDOMEN",
    fields: [
      { key: "abdomenInspection", label: "INSPECCIÓN" },
      { key: "abdomenAuscultation", label: "AUSCULTACIÓN" },
      { key: "abdomenPalpation", label: "PALPACIÓN" },
      { key: "abdomenPercussion", label: "PERCUSIÓN" },
    ],
  },
  {
    letter: "f)",
    title: "EXAMEN NEUROLÓGICO",
    fields: [
      { key: "neuroConsciousness", label: "CONCIENCIA" },
      { key: "neuroSensitivity", label: "SENSIBILIDAD" },
      { key: "neuroMotorStrength", label: "FUERZA MUSCULAR" },
      { key: "neuroMeningeal", label: "SIGNOS MENÍNGEOS" },
    ],
  },
  {
    letter: "g)",
    title: "APARATO GENITOURINARIO",
    fields: [
      { key: "guPpl", label: "PUÑO PERCUSIÓN LUMBAR" },
      { key: "guPrru", label: "PUNTOS DOLOROSOS RENOURETERALES" },
      { key: "guPcv", label: "PUNTOS COSTOVERTEBRALES" },
    ],
  },
];

export function HcRegionalExamSection({
  regionalExam,
  onChange,
}: HcRegionalExamSectionProps) {
  function handleFieldChange(key: keyof HcRegionalExam, value: string) {
    onChange((prev) => ({
      ...prev,
      regionalExam: {
        ...prev.regionalExam,
        [key]: value,
      },
    }));
  }

  function handleRestoreDefaults() {
    onChange((prev) => ({
      ...prev,
      regionalExam: { ...DEFAULT_REGIONAL_EXAM },
    }));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-foreground text-xs font-bold tracking-wide uppercase">
            II.3. EXAMEN REGIONAL
          </h4>
          <p className="text-muted-foreground text-[11px]">
            Todos los campos vienen prellenados con la plantilla base y son
            editables para modificar o adicionar hallazgos.
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleRestoreDefaults}
          className="h-7 px-2 text-xs"
          title="Restaurar textos base del examen regional"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.85} />
          <span>Restaurar base</span>
        </Button>
      </div>

      <div className="space-y-3">
        {REGIONAL_GROUPS.map((group) => (
          <div
            key={group.letter}
            className="border-border bg-muted/20 rounded-xl border p-3 sm:p-3.5"
          >
            <div className="text-foreground mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase">
              <span className="text-primary">{group.letter}</span>
              <span>{group.title}:</span>
            </div>

            <div className="space-y-2">
              {group.fields.map((field) => (
                <div
                  key={field.key}
                  className="grid grid-cols-1 gap-1 sm:grid-cols-12 sm:items-start sm:gap-2.5"
                >
                  <label
                    htmlFor={`hc-reg-${field.key}`}
                    className="text-foreground pt-1.5 text-xs font-semibold sm:col-span-4 md:col-span-3"
                  >
                    {field.label}:
                  </label>
                  <textarea
                    id={`hc-reg-${field.key}`}
                    rows={regionalExam[field.key].length > 90 ? 2 : 1}
                    value={regionalExam[field.key]}
                    onChange={(event) =>
                      handleFieldChange(field.key, event.target.value)
                    }
                    className="border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-ring w-full rounded-lg border px-2.5 py-1.5 text-xs leading-relaxed transition-colors focus-visible:ring-2 focus-visible:outline-none sm:col-span-8 md:col-span-9"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
