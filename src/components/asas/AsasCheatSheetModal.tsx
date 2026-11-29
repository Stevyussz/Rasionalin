"use client";

import React from "react";
import type { AsasChapter } from "@/domain/asas";
import { MathText } from "@/components/math/MathText";
import { BookOpenIcon, CloseIcon } from "@/components/icons/ArchitecturalIcons";

interface AsasCheatSheetModalProps {
  open: boolean;
  onClose: () => void;
  chapter: AsasChapter;
}

export function AsasCheatSheetModal({ open, onClose, chapter }: AsasCheatSheetModalProps) {
  if (!open) return null;

  const decisionRows =
    chapter.decisionGuide && chapter.decisionGuide.length > 0
      ? chapter.decisionGuide
      : chapter.formulas.map((f) => ({
          cue: f.triggerCue,
          formulaLatex: f.formulaLatex,
          firstStep: f.quickExample,
        }));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Contekan cepat bab ini"
        className="w-full max-w-[540px] h-full bg-[var(--surface-elevated)] border-l border-[var(--border-structural)] flex flex-col shadow-2xl"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-structural)] flex items-center justify-between gap-3 bg-[var(--surface-canvas)]">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-text-on-secondary)]">
              <BookOpenIcon size={14} />
              <span>Mode Belajar Mateng · Contekan Bab [C]</span>
            </div>
            <div className="text-sm font-extrabold truncate">{chapter.title}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup contekan bab"
            className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg border border-[var(--border-structural)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-secondary)] text-xs font-extrabold cursor-pointer shrink-0"
          >
            <CloseIcon size={14} />
            <span>Tutup [Esc]</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          <div className="p-3 rounded-xl bg-[var(--ochre-tint)] border border-[var(--ochre-border)] text-xs text-[var(--ochre-ink)] font-semibold leading-relaxed">
            Cocokkan kalimat soal yang sedang kamu hadapi dengan kolom <strong>Kalau Soal Bilang</strong> di bawah ini,
            lalu tulis <strong>Langkah Pertama</strong>-nya di kertas/coretan! (Panel ini hanya tersedia saat latihan,
            otomatis terkunci saat Tryout).
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-secondary)]">
              Tabel Contekan Anti-Blank
            </h4>
            <div className="divide-y divide-[var(--border-structural)] border border-[var(--border-structural)] rounded-xl bg-[var(--surface-canvas)]">
              {decisionRows.map((row, idx) => (
                <div key={idx} className="p-3 space-y-2 text-xs sm:text-sm">
                  <div className="font-extrabold text-[var(--ink-primary)]">
                    <span className="text-[var(--ochre-ink)]">Ciri: </span>
                    <MathText text={row.cue} />
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-structural)] overflow-x-auto">
                    <MathText text={row.formulaLatex} className="font-semibold" />
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                    <strong className="text-[var(--olive-ink)]">Mulai tulis: </strong>
                    <MathText text={row.firstStep} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {chapter.foundationBasics && chapter.foundationBasics.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-secondary)]">
                Fondasi Hitung Anti-Slip
              </h4>
              <div className="divide-y divide-[var(--border-structural)] border border-[var(--border-structural)] rounded-xl bg-[var(--surface-canvas)]">
                {chapter.foundationBasics.map((fb, idx) => (
                  <div key={idx} className="p-3 space-y-1 text-xs leading-relaxed">
                    <div className="font-extrabold text-[var(--ink-primary)]">
                      <MathText text={fb.label} />
                    </div>
                    <div className="text-[var(--ink-secondary)]">
                      <MathText text={fb.explanation} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
