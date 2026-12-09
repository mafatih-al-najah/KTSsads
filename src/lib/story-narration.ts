export interface WordTimestamp {
  text: string;
  startTime: number;
  endTime: number;
  isMilestone?: boolean;
  noSpaceAfter?: boolean;
}

export interface StoryParagraph {
  id: string;
  startTime: number;
  words: readonly WordTimestamp[];
}

export interface StoryClip {
  id: string;
  title: string;
  audioUrl: string;
  durationSec: number;
  envelope50ms: readonly number[];
  paragraphs: readonly [StoryParagraph, StoryParagraph];
}

export interface UnifiedStoryMessage {
  id: string;
  paragraphs: readonly [string, string];
  milestones: readonly string[];
}

export const CLIP_TRANSITION_PAUSE_MS = 1500;

export const STORY_CLIPS: readonly [StoryClip, StoryClip, StoryClip] = [
  {
    id: "message-1",
    title: "الرسالة الأولى",
    audioUrl: "/assets/aistudio/______1_b65223f3.mp3",
    durationSec: 19.128,
    envelope50ms: [
      0, 0, 0, 0, 0, 0, 0, 4, 9, 11, 17, 29, 36, 26, 30, 31, 27, 23, 23, 28, 20, 14, 11, 15, 7, 0,
      7, 16, 23, 31, 24, 11, 10, 24, 29, 7, 7, 13, 27, 21, 12, 8, 24, 16, 15, 36, 53, 23, 20, 27,
      27, 20, 15, 12, 14, 13, 8, 2, 0, 0, 0, 0, 0, 0, 0, 3, 43, 55, 59, 30, 9, 26, 44, 29, 10, 5,
      42, 30, 21, 25, 24, 11, 3, 17, 41, 15, 6, 13, 19, 25, 20, 10, 10, 9, 6, 1, 2, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 1, 7, 17, 33, 52, 53, 82, 50, 28, 21, 31, 40, 26, 7, 3, 43, 30, 6, 18, 24, 15, 9,
      24, 37, 35, 21, 4, 18, 30, 28, 11, 19, 27, 26, 11, 21, 19, 5, 6, 2, 10, 39, 27, 25, 28, 32,
      27, 22, 7, 3, 1, 27, 42, 44, 34, 14, 7, 5, 9, 31, 32, 22, 11, 14, 15, 11, 12, 7, 1, 1, 0, 0,
      0, 0, 1, 0, 0, 0, 0, 0, 5, 38, 25, 16, 43, 11, 3, 2, 29, 30, 30, 30, 31, 22, 11, 10, 24, 24,
      15, 13, 11, 30, 28, 25, 26, 35, 29, 29, 10, 2, 3, 41, 23, 4, 16, 18, 5, 26, 39, 28, 19, 23,
      20, 3, 13, 13, 12, 6, 9, 8, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 15, 17, 5, 41, 100,
      69, 22, 37, 32, 31, 24, 32, 31, 9, 6, 28, 46, 29, 30, 25, 32, 48, 12, 13, 13, 24, 17, 15, 20,
      24, 11, 11, 34, 12, 1, 1, 10, 43, 22, 2, 4, 1, 1, 1, 1, 1, 0, 1, 17, 24, 19, 2, 0, 6, 44, 30,
      38, 35, 20, 2, 2, 23, 51, 33, 36, 33, 14, 7, 24, 20, 17, 17, 14, 11, 8, 3, 13, 3, 1, 1, 0, 0,
      0, 0, 0, 3, 12, 4, 13, 34, 14, 3, 5, 11, 12, 12, 28, 29, 51, 40, 32, 32, 29, 27, 10, 20, 17,
      24, 2, 7, 10, 10, 5, 12, 24, 33, 40, 52, 49, 36, 23, 21, 6, 7, 15, 3, 2, 7, 2, 0, 0,
    ],
    paragraphs: [
      {
        id: "m1-p1",
        startTime: 0.36,
        words: [
          { text: "سنة", startTime: 0.36, endTime: 0.72 },
          { text: "ونصف", startTime: 0.72, endTime: 1.16 },
          { text: "مرت", startTime: 1.16, endTime: 1.54 },
          { text: "واحنا", startTime: 1.54, endTime: 1.94 },
          { text: "شغالين،", startTime: 1.94, endTime: 2.8 },
          { text: "مو", startTime: 3.28, endTime: 3.5 },
          { text: "بس", startTime: 3.5, endTime: 3.74 },
          { text: "نرفع", startTime: 3.74, endTime: 4.06 },
          { text: "ملفات", startTime: 4.06, endTime: 4.38 },
          { text: "ونمشي.", startTime: 4.38, endTime: 4.78 },
        ],
      },
      {
        id: "m1-p2",
        startTime: 5.32,
        words: [
          { text: "خلال", startTime: 5.32, endTime: 5.62 },
          { text: "هاي", startTime: 5.62, endTime: 5.84 },
          { text: "الفترة", startTime: 5.84, endTime: 6.26 },
          { text: "صارت", startTime: 6.26, endTime: 6.62 },
          { text: "عدنا", startTime: 6.62, endTime: 6.96 },
          { text: "أكثر", startTime: 6.96, endTime: 7.32 },
          { text: "من", startTime: 7.32, endTime: 7.58 },
          { text: "1,000", startTime: 7.58, endTime: 8.08, isMilestone: true },
          { text: "ملزمة،", startTime: 8.08, endTime: 8.66, isMilestone: true },
          { text: "وأكثر", startTime: 9.32, endTime: 9.72 },
          { text: "من", startTime: 9.72, endTime: 9.94 },
          { text: "50", startTime: 9.94, endTime: 10.35, isMilestone: true },
          { text: "ملف", startTime: 10.35, endTime: 10.72, isMilestone: true },
          { text: "لكتاب", startTime: 10.72, endTime: 11.15, isMilestone: true },
          { text: "مؤشر،", startTime: 11.15, endTime: 11.78, isMilestone: true },
          { text: "وفوك", startTime: 12.52, endTime: 12.92 },
          { text: "الـ", startTime: 12.92, endTime: 13.06 },
          { text: "2,000", startTime: 13.06, endTime: 13.52, isMilestone: true },
          { text: "ملخص", startTime: 13.52, endTime: 13.98, isMilestone: true },
          { text: "ومخطط", startTime: 13.98, endTime: 14.48, isMilestone: true },
          { text: "حتى", startTime: 14.92, endTime: 15.22 },
          { text: "لا", startTime: 15.22, endTime: 15.42 },
          { text: "تتيه", startTime: 15.42, endTime: 15.82 },
          { text: "بالمادة", startTime: 15.82, endTime: 16.36 },
          { text: "وتختصر", startTime: 16.82, endTime: 17.42 },
          { text: "على", startTime: 17.42, endTime: 17.64 },
          { text: "نفسك", startTime: 17.64, endTime: 18.08 },
          { text: "هواي", startTime: 18.08, endTime: 18.48 },
          { text: "وقت.", startTime: 18.48, endTime: 18.95 },
        ],
      },
    ],
  },
  {
    id: "message-2",
    title: "الرسالة الثانية",
    audioUrl: "/assets/aistudio/______2_470659bd.mp3",
    durationSec: 27.144,
    envelope50ms: [
      0, 0, 0, 0, 0, 0, 0, 0, 9, 12, 16, 12, 21, 39, 29, 24, 25, 9, 11, 22, 28, 30, 25, 31, 28, 22,
      37, 12, 3, 9, 11, 16, 19, 13, 34, 25, 13, 4, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 11, 53, 65, 38, 20,
      15, 58, 55, 34, 26, 29, 26, 6, 6, 29, 29, 28, 27, 11, 7, 15, 15, 11, 12, 10, 9, 8, 3, 1, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 38, 46, 7, 8, 4, 3, 8, 39, 28, 33, 32, 32, 29, 26, 8, 2, 16, 42, 43, 48,
      24, 15, 11, 6, 47, 44, 25, 13, 14, 6, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 21, 17, 10, 42, 9,
      37, 79, 23, 23, 49, 35, 41, 23, 23, 32, 6, 4, 4, 38, 28, 31, 34, 31, 31, 34, 15, 15, 10, 25,
      9, 3, 7, 21, 34, 38, 30, 31, 41, 32, 22, 10, 3, 1, 19, 19, 18, 9, 16, 5, 1, 2, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 0, 9, 44, 51, 100, 79, 43, 53, 54, 40, 28, 32, 37, 29, 18, 5, 5, 39, 53, 33,
      41, 32, 27, 4, 14, 26, 10, 28, 37, 29, 21, 2, 11, 24, 4, 6, 2, 3, 34, 37, 23, 29, 26, 25, 22,
      26, 17, 3, 15, 30, 24, 20, 20, 16, 16, 18, 18, 12, 13, 11, 25, 15, 5, 2, 3, 3, 1, 0, 0, 0, 0,
      0, 0, 0, 10, 36, 57, 33, 18, 11, 36, 34, 22, 8, 1, 1, 1, 0, 0, 4, 10, 9, 23, 84, 21, 13, 16,
      25, 14, 12, 39, 45, 46, 47, 15, 3, 18, 49, 39, 23, 31, 52, 38, 37, 30, 21, 23, 38, 35, 14, 3,
      18, 21, 12, 7, 5, 6, 13, 1, 3, 36, 36, 42, 12, 4, 8, 7, 11, 1, 9, 18, 8, 3, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 53, 67, 13, 85, 80, 44, 15, 30, 23, 25, 27, 90, 30, 28,
      71, 45, 29, 30, 26, 30, 29, 29, 17, 8, 12, 28, 60, 43, 14, 8, 8, 4, 1, 0, 1, 1, 1, 1, 1, 0, 0,
      5, 11, 14, 18, 31, 30, 26, 19, 33, 20, 2, 3, 1, 0, 0, 0, 39, 35, 3, 10, 3, 2, 6, 40, 37, 13,
      4, 3, 1, 1, 1, 0, 0, 0, 0, 1, 19, 35, 48, 34, 27, 5, 8, 10, 59, 56, 13, 2, 3, 9, 33, 38, 44,
      38, 39, 36, 38, 38, 25, 25, 48, 58, 40, 29, 10, 30, 53, 38, 26, 27, 30, 28, 10, 1, 1, 1, 0, 0,
      0, 0, 7, 39, 41, 24, 26, 22, 34, 30, 13, 8, 14, 29, 23, 7, 1, 19, 27, 29, 27, 10, 7, 25, 43,
      43, 13, 26, 18, 4, 1, 1, 1, 1, 0, 1, 6, 11, 27, 13, 4, 22, 27, 24, 26, 43, 37, 30, 27, 34, 22,
      19, 21, 23, 21, 5, 11, 29, 25, 22, 7, 2, 21, 26, 9, 2, 4, 3, 1, 0, 0, 0,
    ],
    paragraphs: [
      {
        id: "m2-p1",
        startTime: 0.36,
        words: [
          { text: "الشي", startTime: 0.36, endTime: 0.65 },
          { text: "اللي", startTime: 0.65, endTime: 0.86 },
          { text: "يخليني", startTime: 0.86, endTime: 1.2 },
          { text: "أوقف", startTime: 1.2, endTime: 1.5 },
          { text: "عنده", startTime: 1.5, endTime: 1.82 },
          { text: "هو", startTime: 2.38, endTime: 2.58 },
          { text: "الدورات", startTime: 2.58, endTime: 3.12 },
          { text: "المجانية:", startTime: 3.12, endTime: 3.74 },
          { text: "أكثر", startTime: 4.28, endTime: 4.62 },
          { text: "من", startTime: 4.62, endTime: 4.82 },
          { text: "12", startTime: 4.82, endTime: 5.26, isMilestone: true },
          { text: "دورة،", startTime: 5.26, endTime: 5.78, isMilestone: true },
          { text: "واستفاد", startTime: 6.38, endTime: 6.88 },
          { text: "منها", startTime: 6.88, endTime: 7.18 },
          { text: "أكثر", startTime: 7.18, endTime: 7.52 },
          { text: "من", startTime: 7.52, endTime: 7.76 },
          { text: "10,000", startTime: 7.76, endTime: 8.32, isMilestone: true },
          { text: "طالب،", startTime: 8.32, endTime: 8.82, isMilestone: true },
          { text: "ووراهن", startTime: 9.52, endTime: 10.02 },
          { text: "فريق", startTime: 10.02, endTime: 10.42 },
          { text: "يضم", startTime: 10.42, endTime: 10.76 },
          { text: "أكثر", startTime: 10.76, endTime: 11.12 },
          { text: "من", startTime: 11.12, endTime: 11.38 },
          { text: "200", startTime: 11.38, endTime: 11.96, isMilestone: true },
          { text: "مصحح", startTime: 11.96, endTime: 12.62, isMilestone: true },
          { text: "تعبوا", startTime: 13.18, endTime: 13.68 },
          { text: "وصححوا", startTime: 13.98, endTime: 14.52 },
          { text: "وتابعوا", startTime: 14.52, endTime: 15.02 },
          { text: "وياكم", startTime: 15.02, endTime: 15.48 },
          { text: "خطوة", startTime: 15.48, endTime: 15.98 },
          { text: "بخطوة.", startTime: 15.98, endTime: 16.58 },
        ],
      },
      {
        id: "m2-p2",
        startTime: 17.5,
        words: [
          { text: "وبآخر", startTime: 17.5, endTime: 17.92 },
          { text: "شهرين", startTime: 17.92, endTime: 18.36 },
          { text: "ونصف", startTime: 18.36, endTime: 18.72 },
          { text: "بس،", startTime: 18.72, endTime: 19.08 },
          { text: "صارت", startTime: 19.58, endTime: 20.08 },
          { text: "أكثر", startTime: 20.38, endTime: 20.88 },
          { text: "من", startTime: 21.38, endTime: 21.64 },
          { text: "3", startTime: 21.64, endTime: 22.02, isMilestone: true },
          { text: "ملايين", startTime: 22.02, endTime: 22.6, isMilestone: true },
          {
            text: "زيارة—",
            startTime: 22.6,
            endTime: 23.22,
            isMilestone: true,
            noSpaceAfter: true,
          },
          { text: "يعني", startTime: 23.58, endTime: 23.86 },
          { text: "الناس", startTime: 23.86, endTime: 24.16 },
          { text: "جانت", startTime: 24.16, endTime: 24.48 },
          { text: "موجودة", startTime: 24.48, endTime: 24.92 },
          { text: "وتعتمد", startTime: 25.28, endTime: 25.68 },
          { text: "على", startTime: 25.68, endTime: 25.86 },
          { text: "هذا", startTime: 25.86, endTime: 26.08 },
          { text: "المكان", startTime: 26.08, endTime: 26.4 },
          { text: "بجد.", startTime: 26.4, endTime: 26.75 },
        ],
      },
    ],
  },
  {
    id: "message-3",
    title: "الرسالة الثالثة",
    audioUrl: "/assets/aistudio/______3_bd8fa3b5.mp3",
    durationSec: 22.464,
    envelope50ms: [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 36, 49, 8, 11, 2, 3, 35, 54, 33, 37, 37, 39, 23, 5, 16, 46,
      45, 39, 46, 41, 32, 13, 10, 9, 38, 43, 38, 23, 10, 33, 58, 54, 56, 53, 44, 38, 36, 33, 35, 37,
      39, 46, 33, 34, 37, 21, 59, 34, 14, 36, 22, 12, 16, 34, 41, 38, 36, 11, 9, 60, 44, 44, 34, 36,
      46, 29, 6, 12, 27, 15, 4, 19, 34, 39, 25, 14, 27, 50, 41, 33, 18, 12, 28, 41, 33, 9, 2, 29,
      10, 5, 2, 36, 15, 7, 4, 2, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 25, 83, 60, 66, 35, 42, 48, 44, 45,
      39, 16, 8, 19, 34, 30, 31, 54, 40, 4, 34, 42, 13, 3, 22, 39, 29, 17, 13, 8, 1, 1, 2, 2, 3, 2,
      1, 11, 100, 86, 64, 44, 44, 46, 11, 12, 43, 46, 44, 30, 49, 35, 29, 36, 44, 49, 34, 17, 15,
      23, 30, 31, 11, 31, 16, 37, 38, 39, 31, 3, 1, 1, 10, 61, 47, 37, 26, 20, 62, 70, 56, 39, 21,
      14, 9, 3, 20, 20, 51, 54, 40, 72, 73, 74, 8, 40, 45, 18, 1, 18, 39, 24, 6, 2, 15, 6, 1, 1, 1,
      0, 0, 0, 1, 3, 35, 26, 22, 20, 42, 42, 24, 15, 2, 1, 1, 1, 1, 1, 2, 1, 1, 26, 39, 17, 22, 49,
      68, 50, 42, 39, 47, 30, 11, 2, 2, 2, 1, 0, 30, 53, 34, 24, 43, 36, 39, 37, 36, 36, 28, 11, 8,
      39, 34, 22, 11, 14, 19, 35, 31, 35, 34, 15, 21, 33, 19, 4, 7, 17, 60, 24, 4, 23, 45, 55, 32,
      6, 29, 48, 35, 27, 17, 70, 58, 30, 37, 23, 3, 42, 38, 35, 34, 10, 7, 21, 29, 18, 22, 20, 19,
      14, 20, 12, 8, 12, 7, 4, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 7, 36, 10, 21, 51, 44, 39, 10,
      9, 26, 33, 51, 34, 29, 21, 39, 35, 18, 4, 23, 22, 2, 6, 2, 0, 0, 0, 0, 0, 7, 6, 10, 12, 23,
      33, 28, 21, 33, 7, 4, 2, 1, 2, 2, 2, 1, 1, 16, 6, 12, 74, 70, 40, 38, 37, 36, 42, 29, 21, 38,
      70, 52, 39, 44, 44, 30, 32, 44, 33, 27, 32, 30, 24, 14, 52, 16, 55, 47, 37, 30, 28, 18, 21,
      10, 8, 19, 15, 12, 9, 4, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ],
    paragraphs: [
      {
        id: "m3-p1",
        startTime: 0.52,
        words: [
          { text: "أكثر", startTime: 0.52, endTime: 0.78 },
          { text: "من", startTime: 0.82, endTime: 1.05 },
          { text: "28", startTime: 1.05, endTime: 1.95, isMilestone: true },
          { text: "تعاون", startTime: 1.98, endTime: 2.45, isMilestone: true },
          { text: "ويا", startTime: 2.45, endTime: 2.72 },
          { text: "مدرسين", startTime: 2.75, endTime: 3.15 },
          { text: "وقنوات", startTime: 3.18, endTime: 3.85 },
          { text: "حتى", startTime: 3.88, endTime: 4.08 },
          { text: "نجمعلكم", startTime: 4.1, endTime: 4.62 },
          { text: "الأفضل،", startTime: 4.65, endTime: 5.22 },
          { text: "والأهم", startTime: 5.8, endTime: 6.22 },
          { text: "من", startTime: 6.22, endTime: 6.42 },
          { text: "كل", startTime: 6.42, endTime: 6.68 },
          { text: "الأرقام", startTime: 6.68, endTime: 7.25 },
          { text: "هو", startTime: 7.6, endTime: 7.84 },
          { text: "المتابعة", startTime: 7.84, endTime: 8.52 },
          { text: "والحجي", startTime: 8.52, endTime: 9.2 },
          { text: "والتوجيه", startTime: 9.38, endTime: 10.02 },
          { text: "بكل", startTime: 10.02, endTime: 10.35 },
          { text: "الأوقات؛", startTime: 10.35, endTime: 11.05 },
          { text: "نسمع،", startTime: 11.48, endTime: 11.88 },
          { text: "نساعد،", startTime: 12.32, endTime: 12.95 },
          { text: "ونحاول", startTime: 13.18, endTime: 13.78 },
          { text: "نكون", startTime: 13.8, endTime: 14.12 },
          { text: "سند", startTime: 14.12, endTime: 14.55 },
          { text: "بفترات", startTime: 14.62, endTime: 15.05 },
          { text: "الضغط", startTime: 15.08, endTime: 15.58 },
          { text: "اللي", startTime: 15.6, endTime: 15.85 },
          { text: "تمرون", startTime: 15.88, endTime: 16.22 },
          { text: "بيها.", startTime: 16.22, endTime: 16.55 },
        ],
      },
      {
        id: "m3-p2",
        startTime: 17.22,
        words: [
          { text: "شكراً", startTime: 17.22, endTime: 17.55 },
          { text: "لكل", startTime: 17.55, endTime: 17.78 },
          { text: "واحد", startTime: 17.78, endTime: 18.04 },
          { text: "وثق،", startTime: 18.04, endTime: 18.38 },
          { text: "وشارك،", startTime: 18.68, endTime: 19.18 },
          { text: "وكان", startTime: 19.58, endTime: 19.92 },
          { text: "وياي", startTime: 19.92, endTime: 20.28 },
          { text: "من", startTime: 20.28, endTime: 20.52 },
          { text: "البداية", startTime: 20.52, endTime: 21.02 },
          { text: "لليوم", startTime: 21.02, endTime: 21.68 },
        ],
      },
    ],
  },
];

export const UNIFIED_STORY_MESSAGES: readonly [
  UnifiedStoryMessage,
  UnifiedStoryMessage,
  UnifiedStoryMessage,
] = [
  {
    id: "message-1",
    paragraphs: [
      "سنة ونصف مرت واحنا شغالين، مو بس نرفع ملفات ونمشي.",
      "خلال هاي الفترة صارت عدنا أكثر من 1,000 ملزمة، وأكثر من 50 ملف لكتاب مؤشر، وفوك الـ 2,000 ملخص ومخطط حتى لا تتيه بالمادة وتختصر على نفسك هواي وقت.",
    ],
    milestones: ["1,000 ملزمة", "50 ملف لكتاب مؤشر", "2,000 ملخص ومخطط"],
  },
  {
    id: "message-2",
    paragraphs: [
      "الشي اللي يخليني أوقف عنده هو الدورات المجانية: أكثر من 12 دورة، واستفاد منها أكثر من 10,000 طالب، ووراهن فريق يضم أكثر من 200 مصحح تعبوا وصححوا وتابعوا وياكم خطوة بخطوة.",
      "وبآخر شهرين ونصف بس، صارت أكثر من 3 ملايين زيارة—يعني الناس جانت موجودة وتعتمد على هذا المكان بجد.",
    ],
    milestones: ["12 دورة", "10,000 طالب", "200 مصحح", "3 ملايين زيارة"],
  },
  {
    id: "message-3",
    paragraphs: [
      "أكثر من 28 تعاون ويا مدرسين وقنوات حتى نجمعلكم الأفضل، والأهم من كل الأرقام هو المتابعة والحجي والتوجيه بكل الأوقات؛ نسمع، نساعد، ونحاول نكون سند بفترات الضغط اللي تمرون بيها.",
      "شكراً لكل واحد وثق، وشارك، وكان وياي من البداية لليوم",
    ],
    milestones: ["28 تعاون"],
  },
];

export function sampleClipAmplitude(clip: StoryClip, currentTimeSec: number): number {
  const index = Math.floor(Math.max(0, currentTimeSec) / 0.05);
  const clamped = Math.min(clip.envelope50ms.length - 1, Math.max(0, index));
  const raw = clip.envelope50ms[clamped] ?? 0;
  return raw / 100;
}

export interface ClipPlaybackCallbacks {
  onTimeUpdate: (currentTimeSec: number, durationSec: number) => void;
  onEnded: () => void;
}

class StoryAudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private activeSessionId = 0;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === "undefined" || typeof Audio === "undefined") {
      return null;
    }
    if (!this.audio) {
      const el = new Audio();
      el.preload = "auto";
      this.audio = el;
    }
    return this.audio;
  }

  /**
   * Call synchronously inside the user's click gesture so mobile/iframe browsers
   * unlock the shared HTMLAudioElement for the entire multi-clip session.
   */
  unlockInGesture(): void {
    const audio = this.ensureAudio();
    if (!audio) return;
    try {
      audio.src =
        "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    } catch {
      /* Safe no-op in headless/restricted environments. */
    }
  }

  stop(): void {
    this.activeSessionId += 1;
    if (!this.audio) return;
    try {
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio.ontimeupdate = null;
      this.audio.pause();
      this.audio.currentTime = 0;
    } catch {
      /* Ignore pause errors during teardown. */
    }
  }

  reset(): void {
    this.stop();
    this.audio = null;
  }

  playClip(clip: StoryClip, callbacks: ClipPlaybackCallbacks): () => void {
    const sessionId = ++this.activeSessionId;
    const audio = this.ensureAudio();
    const expectedDurationSec = clip.durationSec;
    let settled = false;
    let rafId: number | null = null;
    let fallbackIntervalId: number | null = null;
    let safetyTimerId: number | null = null;

    const cleanupLoops = () => {
      if (rafId !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (fallbackIntervalId !== null && typeof window !== "undefined") {
        window.clearInterval(fallbackIntervalId);
        fallbackIntervalId = null;
      }
      if (safetyTimerId !== null && typeof window !== "undefined") {
        window.clearTimeout(safetyTimerId);
        safetyTimerId = null;
      }
    };

    const finish = () => {
      if (settled || this.activeSessionId !== sessionId) return;
      settled = true;
      cleanupLoops();
      callbacks.onTimeUpdate(expectedDurationSec, expectedDurationSec);
      callbacks.onEnded();
    };

    const startTimerFallback = () => {
      if (settled || this.activeSessionId !== sessionId || typeof window === "undefined") return;
      if (safetyTimerId !== null) {
        window.clearTimeout(safetyTimerId);
        safetyTimerId = null;
      }
      const startedAt = Date.now();
      fallbackIntervalId = window.setInterval(() => {
        if (settled || this.activeSessionId !== sessionId) {
          cleanupLoops();
          return;
        }
        const elapsedSec = Math.min(expectedDurationSec, (Date.now() - startedAt) / 1000);
        callbacks.onTimeUpdate(elapsedSec, expectedDurationSec);
        if (elapsedSec >= expectedDurationSec) {
          finish();
        }
      }, 40);
    };

    if (!audio || typeof window === "undefined") {
      startTimerFallback();
      return () => {
        settled = true;
        cleanupLoops();
      };
    }

    try {
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      audio.src = clip.audioUrl;
      audio.currentTime = 0;

      const syncFromAudio = () => {
        if (settled || this.activeSessionId !== sessionId) return;
        const durationSec =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : expectedDurationSec;
        callbacks.onTimeUpdate(audio.currentTime, durationSec);
        if (!audio.ended) {
          rafId = window.requestAnimationFrame(syncFromAudio);
        }
      };

      audio.ontimeupdate = () => {
        if (settled || this.activeSessionId !== sessionId) return;
        const durationSec =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : expectedDurationSec;
        callbacks.onTimeUpdate(audio.currentTime, durationSec);
      };

      audio.onended = finish;
      audio.onerror = () => {
        if (settled || this.activeSessionId !== sessionId) return;
        startTimerFallback();
      };

      safetyTimerId = window.setTimeout(finish, expectedDurationSec * 1000 + 3000);

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            if (settled || this.activeSessionId !== sessionId) return;
            rafId = window.requestAnimationFrame(syncFromAudio);
          })
          .catch(() => {
            if (settled || this.activeSessionId !== sessionId) return;
            startTimerFallback();
          });
      } else if (audio.paused) {
        startTimerFallback();
      } else {
        rafId = window.requestAnimationFrame(syncFromAudio);
      }
    } catch {
      startTimerFallback();
    }

    return () => {
      settled = true;
      cleanupLoops();
      if (this.activeSessionId === sessionId) {
        this.stop();
      }
    };
  }
}

export const storyAudioPlayer = new StoryAudioPlayer();
