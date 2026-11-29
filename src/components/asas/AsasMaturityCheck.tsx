"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { AsasChapter, AsasQuestion } from "@/domain/asas";
import { MathText } from "@/components/math/MathText";
import { CheckIcon, PlayIcon, ResetIcon, TargetIcon } from "@/components/icons/ArchitecturalIcons";
import {
  playCelebrationFanfare,
  playCorrectSound,
  playTapSound,
  playWrongSound,
} from "@/infrastructure/audio/sound-effects";

interface AsasMaturityCheckProps {
  chapter: AsasChapter;
  chapterQuestions: AsasQuestion[];
  onStartWarmup: () => void;
  onStartChapter: () => void;
}

interface DrillCard {
  questionId: string;
  triggerTag: string;
  promptMarkdown: string;
  correctHint: string;
  firstStepPreview: string;
  choices: Array<{ id: string; text: string; isCorrect: boolean }>;
}

function deterministicOrder<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let seed = Math.abs(hash) || 1337;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    seed = (seed * 48271) % 2147483647;
    const j = seed % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function AsasMaturityCheck({
  chapter,
  chapterQuestions,
  onStartWarmup,
  onStartChapter,
}: AsasMaturityCheckProps) {
  const cards = useMemo<DrillCard[]>(() => {
    const distinctByTag: AsasQuestion[] = [];
    const seenTags = new Set<string>();
    const seenHints = new Set<string>();

    // Prefer easier/standard items first so stems feel approachable
    const sorted = [...chapterQuestions].sort((a, b) => {
      const rank = { dasar: 0, ujian: 1, hots: 2 };
      return rank[a.difficulty] - rank[b.difficulty];
    });

    for (const q of sorted) {
      const cleanTag = q.triggerTag.trim();
      const cleanHint = q.formulaHint.trim();
      if (!seenTags.has(cleanTag) && !seenHints.has(cleanHint)) {
        seenTags.add(cleanTag);
        seenHints.add(cleanHint);
        distinctByTag.push(q);
      }
      if (distinctByTag.length >= 4) break;
    }

    const poolHints = sorted.map((q) => ({ id: q.id, hint: q.formulaHint }));

    return distinctByTag.map((q) => {
      const distractors: Array<{ id: string; text: string; isCorrect: boolean }> = [];
      const usedTexts = new Set<string>([q.formulaHint.trim()]);

      for (const cand of poolHints) {
        if (cand.id !== q.id && !usedTexts.has(cand.hint.trim())) {
          usedTexts.add(cand.hint.trim());
          distractors.push({
            id: `${q.id}-d-${distractors.length}`,
            text: cand.hint,
            isCorrect: false,
          });
        }
        if (distractors.length >= 2) break;
      }

      const rawChoices = [
        { id: `${q.id}-correct`, text: q.formulaHint, isCorrect: true },
        ...distractors,
      ];

      return {
        questionId: q.id,
        triggerTag: q.triggerTag,
        promptMarkdown: q.promptMarkdown,
        correctHint: q.formulaHint,
        firstStepPreview: q.stepByStep[0] ?? q.formulaHint,
        choices: deterministicOrder(rawChoices, q.id),
      };
    });
  }, [chapterQuestions]);

  const [cardIdx, setCardIdx] = useState(0);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [wrongChoiceIds, setWrongChoiceIds] = useState<string[]>([]);

  useEffect(() => {
    setCardIdx(0);
    setSolvedIds([]);
    setWrongChoiceIds([]);
  }, [chapter.id]);

  if (cards.length < 2) return null;

  const activeCard = cards[Math.min(cardIdx, cards.length - 1)];
  const isCurrentSolved = solvedIds.includes(activeCard.questionId);
  const allSolved = solvedIds.length >= cards.length;
  const readinessPct = Math.round((solvedIds.length / cards.length) * 100);

  const handlePickChoice = (choice: { id: string; isCorrect: boolean }) => {
    if (isCurrentSolved) return;
    if (choice.isCorrect) {
      const nextSolved = [...solvedIds, activeCard.questionId];
      setSolvedIds(nextSolved);
      setWrongChoiceIds([]);
      if (nextSolved.length >= cards.length) {
        playCelebrationFanfare();
      } else {
        playCorrectSound();
      }
    } else {
      playWrongSound();
      if (!wrongChoiceIds.includes(choice.id)) {
        setWrongChoiceIds((prev) => [...prev, choice.id]);
      }
    }
  };

  return (
    <div
      aria-label="Uji kematangan tebak jurus sebelum soal"
      className="p-4 sm:p-5 rounded-xl border-2 border-[var(--olive-fill)]/40 bg-[var(--olive-tint)]/45 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[var(--olive-ink)]">
            <TargetIcon size={15} />
            <span>Jembatan Anti-Blank · Cek Mateng Dulu (Tanpa Ngitung!)</span>
          </div>
          <h3 className="text-sm sm:text-base font-extrabold text-[var(--ink-primary)]">
            Tes Refleks 5 Detik: Baca Soal → Tebak Pakai Jurus Apa!
          </h3>
          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
            Jangan ngitung angkanya dulu! Latih matamu mengenali <strong>kata kunci pemicu rumus</strong> pada{" "}
            {cards.length} cuplikan soal asli bab ini sampai 100% nyantol sebelum terjun ke latihan.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-num px-2.5 py-1 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-structural)] text-xs font-extrabold text-[var(--olive-ink)]">
            Mateng: {solvedIds.length}/{cards.length} ({readinessPct}%)
          </span>
          {solvedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playTapSound();
                setCardIdx(0);
                setSolvedIds([]);
                setWrongChoiceIds([]);
              }}
              title="Ulangi tes tebak jurus"
              className="inline-flex items-center justify-center min-w-[32px] min-h-[32px] rounded-lg border border-[var(--border-structural)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-secondary)] cursor-pointer"
            >
              <ResetIcon size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Stepper dots */}
      <div className="flex flex-wrap gap-1.5">
        {cards.map((c, idx) => {
          const done = solvedIds.includes(c.questionId);
          const active = idx === cardIdx;
          return (
            <button
              key={c.questionId}
              type="button"
              onClick={() => {
                playTapSound();
                setCardIdx(idx);
                setWrongChoiceIds([]);
              }}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[30px] rounded-lg border text-xs font-extrabold cursor-pointer transition-colors ${
                active
                  ? "bg-[var(--olive-fill)] border-[var(--olive-fill)] text-white"
                  : done
                    ? "bg-[var(--accent-tint)] border-[var(--accent-primary)] text-[var(--accent-text-on-secondary)]"
                    : "bg-[var(--surface-elevated)] border-[var(--border-structural)] text-[var(--ink-secondary)]"
              }`}
            >
              {done && <CheckIcon size={12} />}
              <span>Pola {idx + 1}</span>
            </button>
          );
        })}
      </div>

      {/* Question stem & 3 Strategy Options */}
      <div className="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-structural)] space-y-3.5">
        <div className="space-y-1">
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--ochre-ink)]">
            Kalau di ujian besok muncul soal seperti ini:
          </div>
          <div className="text-sm font-bold text-[var(--ink-primary)] leading-relaxed">
            <MathText text={activeCard.promptMarkdown} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-extrabold text-[var(--ink-secondary)]">
            Pilih jurus / langkah pertama yang tepat (tanpa perlu menghitung hasil akhir):
          </div>
          {activeCard.choices.map((ch, idx) => {
            const wasWrong = wrongChoiceIds.includes(ch.id);
            const showRight = isCurrentSolved && ch.isCorrect;

            let cls =
              "border-[var(--border-structural)] bg-[var(--surface-canvas)] hover:bg-[var(--surface-secondary)] text-[var(--ink-primary)]";
            if (showRight) {
              cls =
                "border-[var(--accent-primary)] bg-[var(--semantic-correct-bg)] text-[var(--accent-text-on-secondary)]";
            } else if (wasWrong) {
              cls = "border-[var(--coral-fill)] bg-[var(--semantic-incorrect-bg)] text-[var(--coral-ink)] opacity-80";
            }

            return (
              <button
                key={ch.id}
                type="button"
                disabled={isCurrentSolved}
                onClick={() => handlePickChoice(ch)}
                className={`w-full text-left p-3 rounded-xl border-2 transition-all flex items-start gap-2.5 ${
                  isCurrentSolved ? "cursor-default" : "cursor-pointer"
                } ${cls}`}
              >
                <span className="font-num text-xs font-extrabold w-5 h-5 rounded border border-current/30 flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div className="text-xs sm:text-sm font-semibold leading-relaxed flex-1">
                  <MathText text={ch.text} />
                </div>
              </button>
            );
          })}
        </div>

        {wrongChoiceIds.length > 0 && !isCurrentSolved && (
          <div className="p-3 rounded-lg bg-[var(--ochre-tint)] border border-[var(--ochre-border)] text-xs font-semibold text-[var(--ochre-ink)]">
            Belum tepat! Perhatikan kata kunci di kalimat soalnya (ciri:{" "}
            <strong>
              <MathText text={activeCard.triggerTag} />
            </strong>
            ), lalu pilih jurus yang cocok!
          </div>
        )}

        {isCurrentSolved && (
          <div className="p-3.5 rounded-xl bg-[var(--accent-tint)] border border-[var(--accent-tint-border)] space-y-2">
            <div className="text-xs font-extrabold text-[var(--accent-text-on-secondary)]">
              MANTAP, NYANTOL! Pola: <MathText text={activeCard.triggerTag} />
            </div>
            <div className="text-xs text-[var(--ink-primary)] leading-relaxed">
              <strong>Contoh eksekusi awalnya nanti:</strong> <MathText text={activeCard.firstStepPreview} />
            </div>
            {cardIdx + 1 < cards.length && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setCardIdx((i) => i + 1);
                    setWrongChoiceIds([]);
                  }}
                  className="px-3.5 min-h-[34px] rounded-lg bg-[var(--accent-primary)] text-white text-xs font-extrabold cursor-pointer hover:opacity-95"
                >
                  Lanjut Tebak Pola {cardIdx + 2} →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {allSolved && (
        <div className="p-4 rounded-xl bg-[var(--surface-elevated)] border-2 border-[var(--accent-primary)] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-extrabold text-[var(--accent-text-on-secondary)]">
              OTAK SUDAH MATENG 100%! Semua pola jurus bab ini sudah nyantol di kepalamu!
            </div>
            <div className="text-xs text-[var(--ink-secondary)]">
              Mulai dari Pemanasan Mudah dulu supaya makin pede, atau sikat Latihan Bab Bertahap (Mudah → HOTS).
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onStartWarmup}
              className="btn-secondary min-h-[38px] px-3.5 text-xs font-extrabold"
            >
              <PlayIcon size={14} />
              <span>Pemanasan Mudah Dulu</span>
            </button>
            <button
              type="button"
              onClick={onStartChapter}
              className="btn-primary min-h-[38px] px-4 text-xs font-extrabold"
            >
              <PlayIcon size={14} />
              <span>Latihan Bab Bertahap</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
