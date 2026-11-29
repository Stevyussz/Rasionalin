import { BIOLOGI_SUBJECT } from "./data-biologi";
import { FISIKA_SUBJECT } from "./data-fisika";
import { KIMIA_SUBJECT } from "./data-kimia";
import { MTK_LANJUT_SUBJECT } from "./data-mtk-lanjut";
import { MTK_WAJIB_SUBJECT } from "./data-mtk-wajib";
import type { AsasChapter, AsasQuestion, AsasSubject, AsasSubjectId } from "./types";

export type {
  AsasChapter,
  AsasDecisionRow,
  AsasFormulaCard,
  AsasFoundationTip,
  AsasOneDayBlock,
  AsasOption,
  AsasOptionKey,
  AsasQuestion,
  AsasSubject,
  AsasSubjectId,
  AsasWorkedExample,
  AsasWorkedStep,
} from "./types";

/** Ordered with Matematika Wajib first (exam tomorrow) followed by Science subjects */
export const ASAS_SUBJECTS: AsasSubject[] = [
  MTK_WAJIB_SUBJECT,
  MTK_LANJUT_SUBJECT,
  FISIKA_SUBJECT,
  KIMIA_SUBJECT,
  BIOLOGI_SUBJECT,
];

export function getAsasSubject(id: AsasSubjectId): AsasSubject {
  return ASAS_SUBJECTS.find((s) => s.id === id) ?? MTK_WAJIB_SUBJECT;
}

export function getAsasChapter(subject: AsasSubject, chapterId: string): AsasChapter {
  return subject.chapters.find((c) => c.id === chapterId) ?? subject.chapters[0];
}

function shuffleWithSeed<T>(items: T[], seedInput: number): T[] {
  const arr = [...items];
  let seed = (seedInput % 2147483647) || 1337;
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 48271) % 2147483647;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function orderByProgressiveDifficulty(items: AsasQuestion[], seed: number): AsasQuestion[] {
  const dasar = shuffleWithSeed(
    items.filter((q) => q.difficulty === "dasar"),
    seed + 11,
  );
  const ujian = shuffleWithSeed(
    items.filter((q) => q.difficulty === "ujian"),
    seed + 23,
  );
  const hots = shuffleWithSeed(
    items.filter((q) => q.difficulty === "hots"),
    seed + 37,
  );
  return [...dasar, ...ujian, ...hots];
}

export type AsasSessionMode = "chapter" | "warmup" | "tryout" | "priority-all" | "all" | "wrong-only";

export function buildAsasSession(params: {
  subjectId: AsasSubjectId;
  mode: AsasSessionMode;
  chapterId?: string;
  wrongIds?: string[];
  seed?: number;
}): {
  title: string;
  subtitle: string;
  questions: AsasQuestion[];
} {
  const subject = getAsasSubject(params.subjectId);
  const seed = params.seed ?? Date.now();

  if (params.mode === "wrong-only") {
    const wrongSet = new Set(params.wrongIds ?? []);
    const missed = subject.questions.filter((q) => wrongSet.has(q.id));
    const list = missed.length > 0 ? missed : subject.questions.slice(0, 5);
    return {
      title: `Remedial Soal Salah · ${subject.shortName}`,
      subtitle: "Basmi titik lemah sebelum masuk ruang ujian",
      questions: orderByProgressiveDifficulty(list, seed),
    };
  }

  if (params.mode === "warmup" && params.chapterId) {
    const ch = getAsasChapter(subject, params.chapterId);
    const chapterQs = subject.questions.filter((q) => q.chapterId === ch.id);
    const gentle = chapterQs.filter((q) => q.difficulty === "dasar" || q.difficulty === "ujian");
    const picked = orderByProgressiveDifficulty(gentle.length > 0 ? gentle : chapterQs, seed).slice(0, 6);
    return {
      title: `Pemanasan Bertahap · Bab ${ch.order}: ${ch.shortTitle}`,
      subtitle: "Mulai dari soal paling ramah untuk membangun percaya diri tanpa HOTS dadakan",
      questions: picked,
    };
  }

  if (params.mode === "chapter" && params.chapterId) {
    const ch = getAsasChapter(subject, params.chapterId);
    const qs = subject.questions.filter((q) => q.chapterId === ch.id);
    return {
      title: `${subject.shortName} · Bab ${ch.order}: ${ch.shortTitle}`,
      subtitle: "Urutan bertahap Mudah → Ujian → HOTS agar otak tidak kaget",
      questions: orderByProgressiveDifficulty(qs, seed),
    };
  }

  if (params.mode === "priority-all") {
    const prioritySet = new Set(subject.priorityChapterIds ?? subject.chapters.map((c) => c.id));
    const focusQuestions = subject.questions.filter((q) => prioritySet.has(q.chapterId));
    return {
      title: `Latihan Penuh Kisi-Kisi · ${subject.name}`,
      subtitle: `${focusQuestions.length} soal terfokus khusus bab yang keluar di ujian`,
      questions: shuffleWithSeed(focusQuestions, seed),
    };
  }

  if (params.mode === "all") {
    return {
      title: `Latihan Penuh · ${subject.name}`,
      subtitle: `${subject.questions.length} soal lengkap seluruh bab`,
      questions: shuffleWithSeed(subject.questions, seed),
    };
  }

  // Balanced Tryout: prioritize priorityChapterIds if present (e.g., 20-soal Fokus Pencacahan & Peluang)
  const targetCount = subject.tryoutCount ?? 15;
  const activeChapters =
    subject.priorityChapterIds && subject.priorityChapterIds.length > 0
      ? subject.chapters.filter((ch) => subject.priorityChapterIds!.includes(ch.id))
      : subject.chapters;

  const buckets = activeChapters.map((ch) =>
    shuffleWithSeed(
      subject.questions.filter((q) => q.chapterId === ch.id),
      seed + ch.order * 97,
    ),
  );
  const picked: AsasQuestion[] = [];
  let cursor = 0;
  while (picked.length < targetCount) {
    let pushedThisRound = false;
    for (const b of buckets) {
      if (cursor < b.length && picked.length < targetCount) {
        picked.push(b[cursor]);
        pushedThisRound = true;
      }
    }
    if (!pushedThisRound) break;
    cursor += 1;
  }

  const isPriorityTryout = Boolean(subject.priorityChapterIds && subject.priorityChapterIds.length > 0);
  return {
    title: isPriorityTryout
      ? `Tryout Fokus Besok (${picked.length} Soal) · ${subject.name}`
      : `Tryout Campur ASAS · ${subject.name}`,
    subtitle: isPriorityTryout
      ? `Simulasi ${picked.length} pola inti mewakili soal ASAS besok (skor 0-100)`
      : `${picked.length} soal seimbang lintas semua bab (skor 0-100)`,
    questions: shuffleWithSeed(picked, seed + 41),
  };
}
