// ✏️ هذا الملف يحتوي على كل محتوى الموقع — عدّل الروابط والأسماء هنا فقط.
import type { StudyResource } from "@/lib/download-options";

export const site = {
  name: "مفاتيح النجاح",
  tagline: "قناة خاصة بتوفير جميع ما يحتاجه الطلاب في مدارس المتميزين",
  telegramChannel: "https://t.me/sad6ths",
  sanaatChannel: "https://t.me/ii999uu",
  whatsappGroup: "https://wa.me/qr/PUOF24PJJNW6A1?s=r",
  contactUsername: "O770ooo",
  email: "Sad6kts@gmail.com",

  // 🖼️ شعار الموقع: الصق هنا رابط الصورة المباشر (ينتهي بـ .png أو .jpg).
  // إذا تركته فارغاً "" يظهر الشعار الحالي الموجود بملفات الموقع.
  // ملاحظة: روابط معاينة imghippo (https://www.imghippo.com/i/...) ليست روابط صور مباشرة
  // ويحظر خادمها التضمين الخارجي. استخدم رابطاً مباشراً ينتهي بصورة فعلية أو اتركه فارغاً.
  logoUrl: "",

  // 🖼️ صورة صفحة «امتياز المتميزين 2026»: الصق هنا رابط الصورة المباشر.
  // إذا تركته فارغاً "" تظهر جملة «سيتم نشر الصورة قريباً» بدل الصورة.
  // ملاحظة: روابط معاينة imghippo ليست روابط صور مباشرة ويحظر خادمها التضمين الخارجي،
  // لذا الصورة محفوظة محلياً في public/excellence-2026.jpg.
  excellenceImageUrl: "/excellence-2026.jpg",
};

export const subjects = [
  "العربي",
  "الإنكليزي",
  "الرياضيات",
  "الإسلامية",
  "الأحياء",
  "الفرنسي",
  "الكيمياء",
  "الفيزياء",
] as const;

export const governorates = [
  "بغداد",
  "البصرة",
  "نينوى",
  "أربيل",
  "النجف",
  "كربلاء",
  "بابل",
  "ذي قار",
  "ديالى",
  "الأنبار",
  "كركوك",
  "صلاح الدين",
  "واسط",
  "ميسان",
  "المثنى",
  "القادسية",
  "السليمانية",
  "دهوك",
] as const;

// المدرسون: أضف لكل محافظة ومادة اسم المدرس ويوزر التليكرام
// مثال: "بغداد": { "الرياضيات": { name: "أ. أحمد", username: "ahmed_math" } }
export const teachers: Partial<
  Record<string, Partial<Record<string, { name: string; username: string }>>>
> = {
  بغداد: { الرياضيات: { name: "أ. مثال", username: "example_teacher" } },
};

// المصححون: غيّر اليوزر هنا متى شئت
export const correctors = [
  { name: "المصحح الأول", subject: "الرياضيات والفيزياء", username: "corrector_1" },
  { name: "المصحح الثاني", subject: "الكيمياء والأحياء", username: "corrector_2" },
  { name: "المصحح الثالث", subject: "العربي والإسلامية", username: "corrector_3" },
  { name: "المصحح الرابع", subject: "الإنكليزي والفرنسي", username: "corrector_4" },
];

export const announcements = [
  {
    date: "2026-10-15",
    title: "انطلاق العام الدراسي 2026",
    body: "تابعوا القناة للحصول على جدول الملازم والمراجعات الأسبوعية.",
  },
  {
    date: "2026-10-10",
    title: "ملازم جديدة متوفرة",
    body: "تمت إضافة ملازم الفيزياء والكيمياء المحدثة في قسم الملازم.",
  },
];

// امتياز المتميزين 2026
export const excellence = [
  {
    title: "شروط الانضمام",
    body: "معدل 95 فما فوق في نصف السنة، والالتزام بالاختبارات الأسبوعية.",
  },
  { title: "المميزات", body: "ملازم حصرية، مراجعات مباشرة، ومتابعة شخصية من المصححين." },
  { title: "طريقة التسجيل", body: "راسل الإدارة عبر التليكرام مع صورة نتيجتك." },
];

// الحدود الدنيا دفعة 2026 (حدّثها عند صدور النتائج)
export const minimums = [
  { college: "الطب", score: "98.53" },
  { college: "طب الأسنان", score: "96.99" },
  { college: "الصيدلة", score: "95.73" },
  { college: "الهندسة", score: "75.37" },
  { college: "التمريض", score: "90.8" },
  { college: "العلوم", score: "70.43" },
  { college: "القانون", score: "79.54" },
  { college: "التربية", score: "70.41" },
];

export const tips = [
  { title: "نظّم وقتك", body: "قسّم يومك إلى جلسات دراسة قصيرة (45 دقيقة) مع راحة 10 دقائق." },
  { title: "حل الأسئلة الوزارية", body: "الأسئلة الوزارية للسنوات السابقة هي أفضل مقياس لمستواك." },
  { title: "النوم الكافي", body: "7 إلى 8 ساعات نوم تثبّت المعلومات وتحسّن التركيز." },
  { title: "راجع باستمرار", body: "المراجعة الأسبوعية تمنع تراكم المادة قبل الامتحان." },
  { title: "ابتعد عن المشتتات", body: "ضع الهاتف بعيداً أثناء الدراسة واستخدمه فقط للمصادر." },
  { title: "ثق بنفسك", body: "النجاح يبدأ بالإيمان بقدرتك، ومفاتيح النجاح معك خطوة بخطوة." },
];

export const tg = (u: string) => `https://t.me/${u.replace(/^@/, "")}`;

// 📄 ملفات PDF: ضع رابط الملف بين علامتي التنصيص.
// الطريقة: ارفع الملف على Google Drive ← مشاركة ← "أي شخص لديه الرابط" ← انسخ الرابط والصقه هنا.
// أو ضع الملف داخل مجلد public/files باسم مثل excellence.pdf واكتب هنا "/files/excellence.pdf"
export const pdfFiles = {
  excellence: "/امتيازات_المتميزين-25-26.pdf",
  // الصق هنا رابط Google Drive بعد رفع ملف الامتيازات ومشاركته مع الجميع.
  excellenceGoogleDrive:
    "https://drive.google.com/file/d/1fcK1U0kKo77lNdZ4UKykoLR_RMjhk5il/view?usp=sharing",
  minimums: "/الحدود الدنيا للقبول المركزي دفعة 2026 (متميزين).pdf",
};

// 📚 كتب المنهج العربي: الصق رابط Google Drive بين علامتي التنصيص لكل جزء من الكتاب.
// الطريقة: ارفع الملف على Google Drive ← مشاركة ← "أي شخص لديه الرابط" ← انسخ الرابط والصقه هنا.
// الكتاب الذي له جزء واحد يكفيه عنصر واحد في parts. الكتاب الذي له أجزاء متعددة يعرض زر لكل جزء.
// اترك القائمة parts فارغة [] حتى يتوفر الكتاب.
// لكل جزء: url = رابط Google Drive للعرض والتحميل، telegramUrl = رابط قناة أو منشور تليكرام.
// اترك الرابط "" إن لم يتوفر؛ يظهر الخيار غير متوفر بدلاً من فتح رابط غير صحيح.
export const arabicBooks: StudyResource[] = [
  {
    label: "كتاب الإسلامية 2026",
    parts: [
      {
        label: "الكتاب كاملاً",
        url: "https://drive.google.com/file/d/1sSfkJBYy3hjBD0-nNr5TxvP_EgrZW_kI/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب اللغة العربية 2026",
    parts: [
      {
        label: "الجزء الأول",
        url: "https://drive.google.com/file/d/1gnacaVOCO7CqgJH74j7monJij_LFewmD/view?usp=sharing",
        telegramUrl: "",
      },
      {
        label: "الجزء الثاني",
        url: "https://drive.google.com/file/d/1TztHvEUgty3NS5yJ-SiGLQffsxyQCS2r/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الإنكليزي 2026",
    parts: [
      {
        label: "كتاب الطالب كامل",
        url: "https://drive.google.com/file/d/15gKj-TmjEaFbP2QStaYwRiAAWoqbDbT2/view?usp=sharing",
        telegramUrl: "",
      },
      {
        label: "كتاب النشاط كامل",
        url: "https://drive.google.com/file/d/1pBMjqDQRehUGGSyzdGpoQjuNRC-H7TfP/view?usp=sharing",
        telegramUrl: "",
      },
      {
        label: "دليل المدرس كامل",
        url: "https://drive.google.com/file/d/1VNnYnyxt6c_0UL3JyuF0b0tteV9tKlhf/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الفيزياء 2026",
    parts: [
      {
        label: "الكتاب كاملاً",
        url: "https://drive.google.com/file/d/1unJocoJQzo2EcxTOkVlbcRo3qkAHcP4e/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الكيمياء 2026",
    parts: [
      {
        label: "الكتاب كاملاً",
        url: "https://drive.google.com/file/d/1zFxxy7RMsSZruIHLgb9Jrki-rQZoLZar/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الأحياء 2026",
    parts: [
      {
        label: "الكتاب كاملاً",
        url: "https://drive.google.com/file/d/1YpJioFfjYdmdBOLK3ZpRXss1O3PsjerA/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الرياضيات 2026",
    parts: [
      {
        label: "الكتاب كاملاً",
        url: "https://drive.google.com/file/d/1wScXZdhnGKpjs4QkXSR2pivmTVNo-Ee7/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الفرنسي 2026 (للمتفوقين)",
    parts: [
      {
        label: "المنهج القديم",
        url: "https://drive.google.com/file/d/13KfpYFxM_cT0RC_pxzXG3xlN1t9JXHlF/view?usp=sharing",
        telegramUrl: "",
      },
      {
        label: "المنهج الجديد",
        url: "https://drive.google.com/file/d/1R__XGYtLXIh3hJg7gP5CET939ZVVT3o2/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
];

// 📚 كتب المتميزين والكتب المؤشرة وملازم المدرسين: أضف العناصر بنفس النموذج.
// انسخ المثال إلى القائمة المطلوبة واحذف // من بدايته، ثم غيّر الاسم والروابط.
// { label: "اسم الكتاب أو الملزمة", parts: [{ label: "الكتاب كاملاً", url: "", telegramUrl: "" }] },
// للكتاب ذي الجزأين، أضف عنصرين داخل parts: "الجزء الأول" و"الجزء الثاني"، لكل منهما روابطه.
// 📚 كتب منهج المتميزين: نفس ترتيب كتب المنهج العربي بالضبط.
// غيّر رابط Google Drive أو رابط تليكرام لأي كتاب بدون ما تغيّر ترتيبه.
export const excellenceBooks: StudyResource[] = [
  {
    label: "كتاب الإسلامية 2026",
    parts: [
      {
        label: "الكتاب كاملاً",
        url: "https://drive.google.com/file/d/1sSfkJBYy3hjBD0-nNr5TxvP_EgrZW_kI/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب اللغة العربية 2026",
    parts: [
      {
        label: "الجزء الأول",
        url: "https://drive.google.com/file/d/1gnacaVOCO7CqgJH74j7monJij_LFewmD/view?usp=sharing",
        telegramUrl: "",
      },
      {
        label: "الجزء الثاني",
        url: "https://drive.google.com/file/d/1TztHvEUgty3NS5yJ-SiGLQffsxyQCS2r/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الإنكليزي 2026",
    parts: [
      {
        label: "كتاب الطالب كامل",
        url: "https://drive.google.com/file/d/15gKj-TmjEaFbP2QStaYwRiAAWoqbDbT2/view?usp=sharing",
        telegramUrl: "",
      },
      {
        label: "كتاب النشاط كامل",
        url: "https://drive.google.com/file/d/1pBMjqDQRehUGGSyzdGpoQjuNRC-H7TfP/view?usp=sharing",
        telegramUrl: "",
      },
      {
        label: "دليل المدرس كامل",
        url: "https://drive.google.com/file/d/1VNnYnyxt6c_0UL3JyuF0b0tteV9tKlhf/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الفيزياء 2026",
    parts: [
      {
        label: "الكتاب كاملاً",
        url: "https://drive.google.com/file/d/1flw96J7Wl0pI3dEEX3_smVCGmAZfVr5G/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الكيمياء 2026",
    parts: [
      {
        label: "الكتاب كاملاً",
        url: "https://drive.google.com/file/d/1JEXSDXHSZCJXTqR4OtG22Rvl-z3KSgmv/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الأحياء 2026",
    parts: [
      {
        label: "الكتاب كاملاً",
        url: "https://drive.google.com/file/d/1OSvisgHSGhgk6AMlTY68Cn3bMAtgV-o0/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الرياضيات 2026",
    parts: [
      {
        label: "الكتاب كاملاً",
        url: "https://drive.google.com/file/d/1EN0LIDZN_ymVHXiaQF4kncpE9aSXm9CO/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
  {
    label: "كتاب الفرنسي 2026 (للمتفوقين)",
    parts: [
      {
        label: "المنهج القديم",
        url: "https://drive.google.com/file/d/13KfpYFxM_cT0RC_pxzXG3xlN1t9JXHlF/view?usp=sharing",
        telegramUrl: "",
      },
      {
        label: "المنهج الجديد",
        url: "https://drive.google.com/file/d/1R__XGYtLXIh3hJg7gP5CET939ZVVT3o2/view?usp=sharing",
        telegramUrl: "",
      },
    ],
  },
];
export const indicatedBooks: StudyResource[] = [];
// 📝 ملازم المدرسين حسب المادة: لإضافة ملزمة، ضعها داخل notes للمادة المطلوبة بهذا الشكل:
// { label: "عنوان الملزمة", parts: [{ label: "الملزمة كاملة", url: "رابط Google Drive", telegramUrl: "رابط تليكرام" }] },
export const teacherNotes: { subject: string; notes: StudyResource[] }[] = [
  { subject: "العربي", notes: [] },
  { subject: "الرياضيات", notes: [] },
  { subject: "الانكليزي", notes: [] },
  { subject: "الكيمياء", notes: [] },
  { subject: "الفيزياء", notes: [] },
  { subject: "الاحياء", notes: [] },
  { subject: "الاسلامية", notes: [] },
  { subject: "الفرنسي", notes: [] },
];

export type Teacher = {
  slug: string;
  name: string;
  photo: string;
};

export type SubjectTeachers = Record<string, Teacher[]>;

export const subjectTeachers: SubjectTeachers = {
  physics: [
    { slug: "motaz-alwadi", name: "معتز الوادي", photo: "" },
    { slug: "dalir-alkhalidi", name: "دلير الخالدي", photo: "" },
    { slug: "hussein-mohammed", name: "حسين محمد", photo: "" },
    { slug: "issam-alshamri", name: "عصام الشمري", photo: "" },
    { slug: "hayder-diwan", name: "حيدر ديوان", photo: "" },
    { slug: "mohammed-ziyad", name: "محمد زياد", photo: "" },
    { slug: "ali-alkhaqani", name: "علي الخاقاني", photo: "" },
  ],
  biology: [
    { slug: "nora", name: "نورا الدايني", photo: "" },
    { slug: "qusay-alnadawi", name: "قصي النداوي", photo: "" },
    { slug: "nadia-alnaimi", name: "نادية النعيمي", photo: "" },
    { slug: "mohammed-alanzi", name: "محمد العنزي", photo: "" },
  ],
  chemistry: [
    { slug: "hussein-alhashimi", name: "حسين الهاشمي", photo: "" },
    { slug: "ahmed-alnadawi", name: "احمد النداوي", photo: "" },
    { slug: "ahmed-alhashimi", name: "احمد الهاشمي", photo: "" },
  ],
  math: [
    { slug: "hayder-abdulaimma", name: "حيدر عبد الائمة", photo: "" },
    { slug: "hayder-walid", name: "حيدر وليد", photo: "" },
    { slug: "qusay-amairi", name: "قصي العميري", photo: "" },
    { slug: "yousif-aljafari", name: "يوسف الجعفري", photo: "" },
  ],
  arabic: [
    { slug: "aqil-alzubaidi", name: "عقيل الزبيدي", photo: "" },
    { slug: "ahmed-alnaimi", name: "احمد النعيمي", photo: "" },
    { slug: "hisham-almaamouri", name: "هشام المعموري", photo: "" },
    { slug: "imad-hameed", name: "عماد حميد", photo: "" },
    { slug: "hussein-ubaida", name: "حسين عبيدة", photo: "" },
    { slug: "rafl-alzubaidi", name: "رفل الزبيدي", photo: "" },
  ],
  english: [
    { slug: "sajjad-alobaidi", name: "سجاد العبيدي", photo: "" },
    { slug: "mohammed-alobaidi", name: "محمد العبيدي", photo: "" },
    { slug: "mohammed-hussein", name: "محمد حسين", photo: "" },
    { slug: "ali-alhashimi", name: "علي الهاشمي", photo: "" },
  ],
  french: [
    { slug: "mohammed-ali-alkinani", name: "محمد علي الكناني", photo: "" },
    { slug: "rana-zuhair", name: "رنا زهير", photo: "" },
    { slug: "othman-alnaimi", name: "عثمان النعيمي", photo: "" },
  ],
  islamic: [
    { slug: "ammar-fadhil", name: "عمار فاضل", photo: "" },
    { slug: "sajid-alakili", name: "ساجد العكيلي", photo: "" },
  ],
};

type TeacherStudySection = {
  slug: string;
  label: string;
  children?: { slug: string; label: string }[];
};

const chapterNumbers = [
  "الأول",
  "الثاني",
  "الثالث",
  "الرابع",
  "الخامس",
  "السادس",
  "السابع",
  "الثامن",
  "التاسع",
];

const chapters = (count: number): TeacherStudySection[] =>
  chapterNumbers.slice(0, count).map((number, index) => ({
    slug: `chapter-${index + 1}`,
    label: `الفصل ${number} | CHAPTER ${index + 1}`,
  }));

export const teacherStudyStructure: {
  slug: string;
  subject: string;
  note?: string;
  sections: TeacherStudySection[];
}[] = [
  {
    slug: "arabic",
    subject: "العربي",
    sections: [
      {
        slug: "part-one",
        label: "الجزء الأول",
        children: [
          { slug: "grammar", label: "القواعد" },
          { slug: "literature", label: "الأدب" },
        ],
      },
      {
        slug: "part-two",
        label: "الجزء الثاني",
        children: [
          { slug: "grammar", label: "القواعد" },
          { slug: "literature", label: "الأدب" },
        ],
      },
    ],
  },
  {
    slug: "math",
    subject: "الرياضيات",
    sections: chapters(6),
  },
  {
    slug: "english",
    subject: "الانكليزي",
    sections: Array.from({ length: 8 }, (_, index) => ({
      slug: `unit-${index + 1}`,
      label: `يونت ${index + 1} | UNIT ${index + 1}`,
    })),
  },
  {
    slug: "chemistry",
    subject: "الكيمياء",
    sections: chapters(8),
  },
  {
    slug: "physics",
    subject: "الفيزياء",
    sections: chapters(9),
  },
  {
    slug: "biology",
    subject: "الاحياء",
    sections: chapters(5),
  },
  {
    slug: "islamic",
    subject: "الاسلامية",
    sections: ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة"].map((number, index) => ({
      slug: `unit-${index + 1}`,
      label: `الوحدة ${number}`,
    })),
  },
  {
    slug: "french",
    subject: "الفرنسي",
    sections: [
      {
        slug: "old-curriculum",
        label: "المنهج القديم",
        children: [
          { slug: "basic-booklet", label: "الملزمة الأساسية" },
          { slug: "old-ministerial", label: "وزاريات المنهج القديم" },
        ],
      },
      { slug: "new-curriculum", label: "المنهج الجديد" },
    ],
  },
];

// 📝 الملازم والواجبات: كل ملزمة تُكتب بهذا الشكل (الاسم، المدرس، السنة، ثم الروابط):
// { label: "اسم الملزمة", teacher: "اسم المدرس", year: "2027", parts: [{ label: "الملزمة كاملة", url: "رابط Google Drive", telegramUrl: "رابط تليكرام" }] },
// المفتاح الأول = المادة: arabic, math, english, chemistry, physics, biology, islamic, french
// المفتاح الثاني = الفصل: chapter-1 ... (للإنكليزي والإسلامية: unit-1 ...)، للفرنسي: old-curriculum/basic-booklet أو old-curriculum/old-ministerial أو new-curriculum
// للعربي: part-one/grammar أو part-one/literature أو part-two/grammar أو part-two/literature
type NotesBySection = Partial<Record<string, Partial<Record<string, StudyResource[]>>>>;

// ⭐ ملازم المتميزين — خانة «الفصول»
export const chapterNotes: NotesBySection = {
  arabic: {
    "part-one/grammar": [
      {
        label: "ملزمة أستاذنا — أسلوب الاستفهام",
        teacher: "عقيل الزبيدي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1hxtzSfeSUpaQ5MX9bIVcFC6K8oR-W0tZ/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=7259897256",
          },
        ],
      },
      {
        label: "ملزمة أستاذنا — أسلوب النفي",
        teacher: "عقيل الزبيدي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/12wWKiELpxnU-lqPXQuR94LpB8p7YJPmH/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=3323249882",
          },
        ],
      },
      {
        label: "ملزمة أستاذنا — أسلوب التوكيد",
        teacher: "عقيل الزبيدي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1g1kwn6WjNhm5UDAeNEa9VY-0ZQ_R9LVS/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=1975932053",
          },
        ],
      },
      {
        label: "ملزمة أستاذنا — أسلوب التقديم والتأخير",
        teacher: "عقيل الزبيدي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/13LfZJH1B_2RXWPKo-LzfjX59fqXpgTwT/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=8308226031",
          },
        ],
      },
      {
        label: "ملزمة أستاذنا — أسلوب النداء",
        teacher: "عقيل الزبيدي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1pzIFL3S-d9rCV3atxnpeaOm46HHNI-mr/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=2711266843",
          },
        ],
      },
    ],
  },
  math: {
    "chapter-1": [
      {
        label: "ملزمة الفصل الأول (متميزين)",
        teacher: "حيدر عبد الائمة",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1Zprib0TQNs5bwm1gdWWXDzViaRIh95T5/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل الأول (متميزين)",
        teacher: "حيدر وليد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1sT2xgwrk1PF2nfElPTFnrshzEd02juHt/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية — الفصل الأول (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1FHL7NGXyemnhByRr_zMDJ2Kj4M_7GD96/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الوزاريات — الفصل الأول (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1bn1PPiDcTyA0kFWdFtkYpBl9ZnMwCHnZ/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الإثرائيات — الفصل الأول (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1E2y6LpjJ6_FW9EJfRNzTTmDa5tPuYjQM/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية — الفصل الأول (متميزين)",
        teacher: "يوسف الجعفري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1RRysRBeF6Se2cSxutq_wVq8dJaDLNsnc/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "وزاريات الفصل الأول (متميزين)",
        teacher: "يوسف الجعفري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1U81DmzXfC9rAGJ3u1EBVAHnnU9dsZotH/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "ملزمة الفصل الثاني (متميزين)",
        teacher: "حيدر عبد الائمة",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/19O8OeYyP624Xqvsa7f67gOo1xvFdVuQX/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل الثاني (متميزين)",
        teacher: "حيدر وليد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1s915ZO5MbxgL5uM_52_gfsCfPdV-5oUM/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية — الفصل الثاني (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1BJqh91VMbaY6RchK6lOQ8railUEws6W2/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الوزاريات — الفصل الثاني (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1CkJm_S3cewcHTaGh94uqUQPermCOuOOx/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الإثرائيات — الفصل الثاني (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1eSRzHv0VQQunw527RnJyrQPcYmC5X9V8/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية — الفصل الثاني (متميزين)",
        teacher: "يوسف الجعفري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/10EoSIFGE8QwTMR_ydgV6eUKaGn53og-p/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "وزاريات الفصل الثاني (متميزين)",
        teacher: "يوسف الجعفري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/149nJyUaKkMcaxZL9JxCWhcpMkDIB9muF/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "ملزمة الفصل الثالث (متميزين)",
        teacher: "حيدر عبد الائمة",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/14GWOjlKhiuVlr_7Qh8feCSbeUQMv1gVw/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل الثالث (متميزين)",
        teacher: "حيدر وليد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1EGuGMKRKc8k0wqzHenNJhjN6ng2o7y3N/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية — الفصل الثالث (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1ktRUl9WZeqtAZ256sCNwMRURtYBxkge9/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الوزاريات — الفصل الثالث (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1mhRVk1sQPi4oDf4UP3BLOYzfPNXjhc0e/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الإثرائيات — الفصل الثالث (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1wO94izkPlhfFtmiqlxITkE11yIw2Qp-8/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية — الفصل الثالث (متميزين)",
        teacher: "يوسف الجعفري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1h7Vcg3X8Ra3O4NnhVmhvxok6GsoFVuAP/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-4": [
      {
        label: "ملزمة الفصل الرابع (متميزين)",
        teacher: "حيدر وليد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/175Q--pZ8ZaqwBTsuAngDhSFx2NZEBWay/view?usp=sharing",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية — الفصل الرابع (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1ugaJwD7uvPdTIM_ydfaq2eg1rycXCF3B/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الوزاريات — الفصل الرابع (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1lFj3FKUfNSl0bSygewV6K3gSee3OjsF9/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الإثرائيات — الفصل الرابع (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1tIi-bZB7PvU32KC1vu89T3HhVG2-VXRd/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-5": [
      {
        label: "ملزمة الفصل الخامس (متميزين)",
        teacher: "حيدر وليد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1jX50ful9feltSMJukgDMKc06-PPCVKnl/view?usp=sharing",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية — الفصل الخامس (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1ITt_AtPKl6ogYDS1xjEPepUe2Lg9eYZ3/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الوزاريات — الفصل الخامس (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/13OlbJzNR92b89E6O4xFTuAIdGYIFWZWF/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الإثرائيات — الفصل الخامس (متميزين)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1r9imSEZRKkqEvGnWTLeRTDOeFhDhW1o3/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-6": [
      {
        label: "ملزمة الفصل السادس — الهندسة الفضائية (متميزين)",
        teacher: "حيدر وليد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1_7REF2_KV7nk5n3G4apHIvoKBmGUyqST/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  english: {
    "unit-1": [
      {
        label: "Unit 1",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 1",
            url: "https://drive.google.com/file/d/1fQyZrqlx2Kv2q-sslab0eZ3iLJucB1dp/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "English Literature — Part 1",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Part 1",
            url: "https://drive.google.com/file/d/1qLAx8QPaohtOleKsN46BkPjHhauBLG6N/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-2": [
      {
        label: "Unit 2",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 2",
            url: "https://drive.google.com/file/d/1Ds7yH9XnSh-9M015JfBjSxe8kfPr9JND/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-3": [
      {
        label: "Unit 3",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 3",
            url: "https://drive.google.com/file/d/15n1BarYDgUaf5piwY2_54cir7Xhk_eNm/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-4": [
      {
        label: "Unit 4",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 4",
            url: "https://drive.google.com/file/d/1gmtx8uQXBqFI4UxBHpvb_x2Tgaygkl9s/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-5": [
      {
        label: "Unit 5",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 5",
            url: "https://drive.google.com/file/d/1LfP9E_m6xa3D-s_Q2Oqkmqp_miQO7irc/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-6": [
      {
        label: "Unit 6",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 6",
            url: "https://drive.google.com/file/d/13jWPf6LoxfIj6Jb1owDGLYdCQV_uAEFL/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-7": [
      {
        label: "Unit 7",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 7",
            url: "https://drive.google.com/file/d/1UGQr24sirYv8K0AfLzFU1W6gN06VuNsq/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-8": [
      {
        label: "Unit 8",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 8",
            url: "https://drive.google.com/file/d/1XCFKKToSoSUlWbG4oN58UuQ3lokIzrL-/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  chemistry: {
    "chapter-1": [
      {
        label: "ملزمة الفصل الأول (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1K8vRvkkIQTMC5vHfLxXg7DRU4kSEPtfJ/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل الأول (متميزين)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1YhvBJXCbV2P5y-PCnF6uS0bgY8ojLEsG/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "ملزمة الفصل الثاني (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1mlIB2Ng0ouk5jloKZgBPi5L6Tecv2YHY/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل الثاني (متميزين)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1L-OlkV_47StQz7aG_oUw1IPiOTu_fUb4/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "ملزمة الفصل الثالث (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1NXu0MD0oZETWzKpcmZGlTW-C3qIYl62d/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل الثالث (متميزين)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1AyZ0_7GqgtdDA57XolcLQTqzNHjNzNRy/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-4": [
      {
        label: "ملزمة الفصل الرابع (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/15VFNt7y8qmlebbgJAuE-PpMiYE-EwFAr/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل الرابع (متميزين)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1stwiQ77trFnHnYKdjAMjpBEe--lsNIJg/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-5": [
      {
        label: "ملزمة الفصل الخامس (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1Y7feDzy4_skEW_cHId53izatjSyuRa7F/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل الخامس (متميزين)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1nqropyfse0RmNXGWcyTz-UOZcSy5zRC_/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-6": [
      {
        label: "ملزمة الفصل السادس (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1K4cJriClAHYEdhYgoHzcR0K8uQbTB1OG/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل السادس (متميزين)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1K3P3K27dZu9rntczCJ9ND6DP3s3INpU8/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-7": [
      {
        label: "ملزمة الفصل السابع (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1_db85kUcPq7HdguJlwccvuKmxRPLkQBW/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل السابع (متميزين)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1dLWuB-PglEkWW701xcaV8tMGRkVnx4JC/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-8": [
      {
        label: "ملزمة الفصل الثامن (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/19QJBePEAP4Jgr3tAzT7PJCZ6G8VWWu3L/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ملزمة الفصل الثامن (متميزين)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1dfVjmHcVLiOs06dHMhO_4fuGhbfnqII4/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  physics: {
    "chapter-1": [
      {
        label: "كلاميات ومسائل الفصل الأول",
        teacher: "عصام الشمري",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1404Gn_s0YI5WxrGKr3NysfDOZyhjWMLz/view?usp=sharing",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=5316089838",
          },
        ],
      },
      {
        label: "ملزمة الفصل الأول (متميزين)",
        teacher: "علي الخاقاني",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1zIxFUlP4QT163fGo-vEeYu3BHbwNv32l/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الأول (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/11egz_FNZnReJRx4Dg6L_6bzDDxOYjEc7/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الأول (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/11EYEE6I-gvhWL71oMMV-fjfbH9SAmZn9/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "كلاميات ومسائل الفصل الثاني",
        teacher: "عصام الشمري",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1jXC55Y4TwKh6WQItHtz5Hj_SiJ8TI2Ss/view?usp=sharing",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=3171811744",
          },
        ],
      },
      {
        label: "ملزمة الفصل الثاني (متميزين)",
        teacher: "علي الخاقاني",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1rM9oZ09rXgiQLmjdNRlGoQOJezSrj_lr/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الثاني (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1Z8SQtQuv6ZgVwOI0aEp-tgq2KhwkamYu/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الثاني (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1oxuIKAhqGQNvRR4pdmeKHqZ_zDjloBFw/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "كلاميات الفصل الثالث",
        teacher: "عصام الشمري",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1mm8eO8fC7pXT9VnRUEBfuC-KLEJdLuzp/view?usp=sharing",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=9242938591",
          },
        ],
      },
      {
        label: "كلاميات الفصل الثالث (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1ULgLbacjXNGVQCYspmyj6ndl9S3e6v2G/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الثالث (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1Eb3dSdYGG-IwMvE9B2VhTe7rUdY7mGK4/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-4": [
      {
        label: "كلاميات الفصل الرابع (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1ODzyXp18xAfrO6JfDDghbFurBI3dDffd/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الرابع (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1XOb1YF--Fzr32QZz4K1IYbH9E75nW9k7/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-5": [
      {
        label: "كلاميات الفصل الخامس (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1jMzQLKrI4k9bgmd7YkwtyWCUSbJgrAMR/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الخامس (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1-qhb4DjssTGRjcdSXtMAo7sioCly-2QZ/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-6": [
      {
        label: "كلاميات الفصل السادس (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1CNZ4zln8PLp2gDhCydxrNFO-dvEMWUDc/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل السادس (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/12y9kpy2TDejZQ3lt2c6EfaIBqFe4IzEg/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-7": [
      {
        label: "كلاميات الفصل السابع (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1hNYLm9XA2392zn1nNEG5apA6GI8ti-Xw/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل السابع (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1BGO9shCXXdqK9OQjAt5FIiXkAah0LT_l/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-8": [
      {
        label: "كلاميات الفصل الثامن (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1DgiGb7DGtZqpcGyjyS8L8F8uoziIItfa/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الثامن (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1tc2NjGv6YpXGs4xIveWyiEL8vUoMGGlw/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-9": [
      {
        label: "كلاميات الفصل التاسع (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vpKvPPhBxgJ-ec3_-qHo8y2hn1TysLYe/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل التاسع (متميزين)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1GHxFIgeiqLZrjjVgzkBYdB9KEPtmB1bb/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  biology: {
    "chapter-1": [
      {
        label: "ملزمة الفصل الأول (متميزين)",
        teacher: "محمد العنزي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1jddNzPxpvYJnCmhkYzuMt-T9Pln-E4CS/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كبسولة المخططات — الفصول 1 و 2 (متميزين)",
        teacher: "محمد العنزي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1ZpClNaIF9Wu4t_MAxd2B5eisZBn6Pm0n/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كبسولة الرسومات — الفصول 1 و 2 (متميزين)",
        teacher: "محمد العنزي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/16JRZn9MrwkS9KrJUikgrKP7ij83Pndik/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "ملزمة الفصل الثاني (متميزين)",
        teacher: "محمد العنزي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "/assets/aistudio/_____________________________ddb94170.pdf",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كبسولة المخططات — الفصول 1 و 2 (متميزين)",
        teacher: "محمد العنزي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1ZpClNaIF9Wu4t_MAxd2B5eisZBn6Pm0n/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كبسولة الرسومات — الفصول 1 و 2 (متميزين)",
        teacher: "محمد العنزي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/16JRZn9MrwkS9KrJUikgrKP7ij83Pndik/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "ملزمة الفصول 3 و 4 (متميزين)",
        teacher: "محمد العنزي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1YOYCCAbYsqhjkMlGyo6h45H4VsCx63-u/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-4": [
      {
        label: "ملزمة الفصول 3 و 4 (متميزين)",
        teacher: "محمد العنزي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1YOYCCAbYsqhjkMlGyo6h45H4VsCx63-u/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  islamic: {
    "unit-1": [
      {
        label: "ملزمة الإسلامية الكاملة 2027",
        teacher: "ساجد العكيلي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vWSmi1UByXk2QwKY0GXQ2YwBhCEkkH55/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-2": [
      {
        label: "ملزمة الإسلامية الكاملة 2027",
        teacher: "ساجد العكيلي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vWSmi1UByXk2QwKY0GXQ2YwBhCEkkH55/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-3": [
      {
        label: "ملزمة الإسلامية الكاملة 2027",
        teacher: "ساجد العكيلي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vWSmi1UByXk2QwKY0GXQ2YwBhCEkkH55/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-4": [
      {
        label: "ملزمة الإسلامية الكاملة 2027",
        teacher: "ساجد العكيلي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vWSmi1UByXk2QwKY0GXQ2YwBhCEkkH55/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-5": [
      {
        label: "ملزمة الإسلامية الكاملة 2027",
        teacher: "ساجد العكيلي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vWSmi1UByXk2QwKY0GXQ2YwBhCEkkH55/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  french: {
    "old-curriculum/basic-booklet": [
      {
        label: "الملزمة الأساسية",
        teacher: "محمد علي الكناني",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1Fug5DYnGKkROOcMhNOiBCPTYpvhiSvrd/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية",
        teacher: "رنا زهير",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1l5jViEFCGXgA2wcYEs-RAfGp40sXzPoI/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية",
        teacher: "عثمان النعيمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1icz6OkgxxPT8lbQhEifUhOW5VfPRFRdr/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "old-curriculum/old-ministerial": [
      {
        label: "وزاريات المنهج القديم مع الحلول",
        teacher: "عثمان النعيمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1mFea6C1N9suWHXi3rOSOz9Ajk6bNZKCl/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
};

// ⭐ ملازم المتميزين — خانة «الواجبات» (نفس مفاتيح الفصول)
export const homeworkNotes: NotesBySection = {
  chemistry: {
    "chapter-1": [
      {
        label: "واجبات الفصل الأول (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1MTXY7Oz_KBABZYrinmjUDj6RYnvhjGcE/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "واجبات الفصل الثاني (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1kFSK9NHjmhnPKM4jbXHPBRyvuDCugS6v/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "واجبات الفصل الثالث (متميزين)",
        teacher: "حسين الهاشمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1lc-i3BevA9HRyLtGOIpt0XoPDfNmoocE/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  physics: {
    "chapter-1": [
      {
        label: "واجبات الفصل الأول",
        teacher: "عصام الشمري",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1lwfsBL3kG-cZ_31C3GuVIZ1MqwTB1-CE/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=3438340348",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "واجبات الفصل الثاني",
        teacher: "عصام الشمري",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1kjmcY_OiiWXPNWLSjXHo4MisPlgdecXt/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=6631657380",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "واجبات الفصل الثالث",
        teacher: "عصام الشمري",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1ldCo9_U_Md8yuvYnGv-6IM6OF5mLcwcq/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=9242938591",
          },
        ],
      },
    ],
  },
  biology: {
    "chapter-1": [
      {
        label: "واجبات الفصول 1 و 2 (متميزين)",
        teacher: "محمد العنزي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1IBG6CiFlxcS4NBHV-Bljitu-Xo5EG8ZP/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "واجبات الفصول 1 و 2 (متميزين)",
        teacher: "محمد العنزي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1IBG6CiFlxcS4NBHV-Bljitu-Xo5EG8ZP/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
};

// 📘 ملازم المنهج العربي — خانة «الفصول» (نفس الشكل والمفاتيح)
export const arabicCurriculumChapterNotes: NotesBySection = {
  arabic: {
    "part-one/grammar": [
      {
        label: "ملزمة أستاذنا — أسلوب الاستفهام",
        teacher: "عقيل الزبيدي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1hxtzSfeSUpaQ5MX9bIVcFC6K8oR-W0tZ/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=7259897256",
          },
        ],
      },
      {
        label: "ملزمة أستاذنا — أسلوب النفي",
        teacher: "عقيل الزبيدي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/12wWKiELpxnU-lqPXQuR94LpB8p7YJPmH/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=3323249882",
          },
        ],
      },
      {
        label: "ملزمة أستاذنا — أسلوب التوكيد",
        teacher: "عقيل الزبيدي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1g1kwn6WjNhm5UDAeNEa9VY-0ZQ_R9LVS/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=1975932053",
          },
        ],
      },
      {
        label: "ملزمة أستاذنا — أسلوب التقديم والتأخير",
        teacher: "عقيل الزبيدي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/13LfZJH1B_2RXWPKo-LzfjX59fqXpgTwT/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=8308226031",
          },
        ],
      },
      {
        label: "ملزمة أستاذنا — أسلوب النداء",
        teacher: "عقيل الزبيدي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1pzIFL3S-d9rCV3atxnpeaOm46HHNI-mr/view?usp=drivesdk",
            telegramUrl: "https://telegram.me/mafatee7_test_bot?start=2711266843",
          },
        ],
      },
    ],
  },
  math: {
    "chapter-3": [
      {
        label: "الملزمة الأساسية — الفصل الثالث (عربي)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1uJgrJtAwNsWJ4qThoOzzgaHvft0bl75W/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الوزاريات — الفصل الثالث (عربي)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1d9j_7k9keV4wGVWPQWqKOv8LrlNC-xBg/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "ثنائية الإثرائيات — الفصل الثالث (عربي)",
        teacher: "قصي العميري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1iMlT753yRYKku9LfNshYry1TGEfmD_7x/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-4": [
      {
        label: "ملزمة الفصل الرابع (عربي)",
        teacher: "حيدر وليد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/175Q--pZ8ZaqwBTsuAngDhSFx2NZEBWay/view?usp=sharing",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-5": [
      {
        label: "ملزمة الفصل الخامس (عربي)",
        teacher: "حيدر وليد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1jX50ful9feltSMJukgDMKc06-PPCVKnl/view?usp=sharing",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  english: {
    "unit-1": [
      {
        label: "Unit 1",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 1",
            url: "https://drive.google.com/file/d/1fQyZrqlx2Kv2q-sslab0eZ3iLJucB1dp/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "English Literature — Part 1",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Part 1",
            url: "https://drive.google.com/file/d/1qLAx8QPaohtOleKsN46BkPjHhauBLG6N/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-2": [
      {
        label: "Unit 2",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 2",
            url: "https://drive.google.com/file/d/1Ds7yH9XnSh-9M015JfBjSxe8kfPr9JND/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-3": [
      {
        label: "Unit 3",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 3",
            url: "https://drive.google.com/file/d/15n1BarYDgUaf5piwY2_54cir7Xhk_eNm/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-4": [
      {
        label: "Unit 4",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 4",
            url: "https://drive.google.com/file/d/1gmtx8uQXBqFI4UxBHpvb_x2Tgaygkl9s/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-5": [
      {
        label: "Unit 5",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 5",
            url: "https://drive.google.com/file/d/1LfP9E_m6xa3D-s_Q2Oqkmqp_miQO7irc/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-6": [
      {
        label: "Unit 6",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 6",
            url: "https://drive.google.com/file/d/13jWPf6LoxfIj6Jb1owDGLYdCQV_uAEFL/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-7": [
      {
        label: "Unit 7",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 7",
            url: "https://drive.google.com/file/d/1UGQr24sirYv8K0AfLzFU1W6gN06VuNsq/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-8": [
      {
        label: "Unit 8",
        teacher: "سجاد العبيدي",
        parts: [
          {
            label: "Unit 8",
            url: "https://drive.google.com/file/d/1XCFKKToSoSUlWbG4oN58UuQ3lokIzrL-/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  chemistry: {
    "chapter-1": [
      {
        label: "ملزمة الفصل الأول (عربي)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1SROh5yxcRI6E1rw1SH6Dr8tNbwWBNOIV/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "ملزمة الفصل الثاني (عربي)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1Utx4z8zn5V3x1_1fvri8SR96Fo920eDW/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "ملزمة الفصل الثالث (عربي)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/19bGLbuD5o5rVyAdpv9c7twS1yYrO2Y0f/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-4": [
      {
        label: "ملزمة الفصل الرابع (عربي)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1CiJlJVUjhQ-jbAU39jOGUr5S4mFc1o0L/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-5": [
      {
        label: "ملزمة الفصل الخامس (عربي)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1xmep2hAS41d62Hnh53azdjsA3L_83kq7/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-6": [
      {
        label: "ملزمة الفصل السادس (عربي)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1XPMO4WhrZqVdUNjfFC-DTljSKwm3KEs3/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-7": [
      {
        label: "ملزمة الفصل السابع (عربي)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الجزء الأول",
            url: "https://drive.google.com/file/d/1OZx74SM4zJ--RQI-R3GMqurpk34uhbXF/view?usp=drivesdk",
            telegramUrl: "",
          },
          {
            label: "الجزء الثاني",
            url: "https://drive.google.com/file/d/1E9EdjEa5PEKsR4EWOMxKxGJvrlI_W8bI/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-8": [
      {
        label: "ملزمة الفصل الثامن (عربي)",
        teacher: "احمد النداوي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1--P9xyGqvGDkOPfermiEbOophig-h8LX/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  physics: {
    "chapter-1": [
      {
        label: "مسائل الفصل الأول (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/18o6tTEpujjChLm6x37-oI3p68xJOxhAn/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الأول (عربي)",
        teacher: "حيدر ديوان",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1FcNtrJxO5ljPMVUeBR136Bm1Lj6a_vxh/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الأول (عربي)",
        teacher: "حيدر ديوان",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1ZrC4bWifuWz5SpH2T3ynOKx-zWnJ8anK/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الأول (عربي)",
        teacher: "عصام الشمري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1wqDxEnbywThVeFcbksuxhYyDPfLyqWJu/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الأول (عربي)",
        teacher: "عصام الشمري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1fUDAiqdtQ2jkRV28EEW3pJnD5VLVueF7/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "فيزياء الفصل الأول (عربي)",
        teacher: "محمد زياد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1neDfqCbUQX7frr0gdsCetjgbQYafHlz3/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "مسائل الفصل الثاني (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1GwuXkiaFo1ElSJkspo8Y-Wqr8jTQ46ET/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "وزاريات كلاميات الفصل الثاني (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1mnDSBnnoaQJkfOZQ4sQxOAMOXMHOiKBF/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الثاني (عربي)",
        teacher: "حيدر ديوان",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1OJrZ47q8w7wIWUKx00tg7oRajqoVDqTi/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الثاني (عربي)",
        teacher: "حيدر ديوان",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1hemy6AxQCrZFvbn93LalZsUCEEjYQshu/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الثاني (عربي)",
        teacher: "عصام الشمري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1zdDi-KCL5CV3XmQ4HhUq_SPNyP-mtsV6/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الثاني (عربي)",
        teacher: "عصام الشمري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1L1QsBIrUWlY1WBb3lX-EQvgbHo_ufb0h/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "فيزياء الفصل الثاني (عربي)",
        teacher: "محمد زياد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1RMUTG1Jsb7FBEK5d68IaoARR63kzIGlE/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "مسائل الفصل الثالث (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1FiBJE43ebmdTqMAfFEkkPdM_ST11o_Fl/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "وزاريات الفصل الثالث (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1HhFeFW0ge_Bexx9aqU1WAMaWObR_TLxt/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الثالث (عربي)",
        teacher: "حيدر ديوان",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1zfAaAIu5h2KbpEcEbOknqqp9vTK6Qhfo/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الثالث (عربي)",
        teacher: "حيدر ديوان",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1IsyEoBGKazWfLNMJaJ4QVP6Mx0gITLBx/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الثالث (عربي)",
        teacher: "عصام الشمري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1laiy9KiybHZgpcMgEN418O4UkOZh0jU5/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الثالث (عربي)",
        teacher: "عصام الشمري",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/13PnjE1oh3S265KZBKzINVXCGonRqtGQV/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "فيزياء الفصل الثالث (عربي)",
        teacher: "محمد زياد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/14UKws0V5WCwDKsHDXk-FjYtQ7bRUdvMQ/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-4": [
      {
        label: "وزاريات كلاميات الفصل الرابع (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1hjbJpoX7MXBlrI5uW16qdY1xC50ZRtZL/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصول 4، 5، 6، 7 (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1xyl0bbVNkaao1QzhYjJH1CNtDdD32a_n/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الرابع (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1x1CuOJX_Sba52PkPVjQUnT4WpSxUa-sr/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الرابع (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1VJQECunyMwFfDTlRjeZecDH06s4U3G-8/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-5": [
      {
        label: "وزاريات كلاميات الفصل الخامس (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1CA64WMfU-JaoFo1Hc8-mJVrhnECfAuCJ/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصول 4، 5، 6، 7 (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1xyl0bbVNkaao1QzhYjJH1CNtDdD32a_n/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الخامس (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1ESUGZzuYal3CKCbAYpUx-_e1G9anwSRT/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الخامس (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1lC_nfdrSDvX3sc22IYMPUGcba_plc34J/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-6": [
      {
        label: "وزاريات كلاميات الفصل السادس (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1Vuas7LsS7NGhIpvxNZwqXh0tK1060D_b/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصول 4، 5، 6، 7 (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1xyl0bbVNkaao1QzhYjJH1CNtDdD32a_n/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل السادس (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1JlntZ4vTMa2LSKbVr2Kg1IM4aKDL7XpU/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل السادس (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1KjMdfHNlb84NMc3bJw6duWAToWEA6G51/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-7": [
      {
        label: "وزاريات كلاميات الفصل السابع (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1wAiQhkvp6Ll9grNGNOXqN-w73sGBra2c/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصول 4، 5، 6، 7 (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1xyl0bbVNkaao1QzhYjJH1CNtDdD32a_n/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل السابع (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1GdL2E3zUdJl_7z9uUWyf7PKFMWyPBVn3/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل السابع (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1F7nN0yt-Q7lvJUh2vbhmTgoSyQFvll9f/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-8": [
      {
        label: "وزاريات كلاميات الفصل الثامن (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1LVaseOdAg2zkK1WGgIVLdJxxnN57ZbFw/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل الثامن (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1WQLFhV35J0RXWcWh3-4U1lGvMJ1UXQND/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل الثامن (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1KWKND5IDV_yYa7W4S39lvezodBpd8t75/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-9": [
      {
        label: "وزاريات كلاميات الفصل التاسع (عربي)",
        teacher: "حسين محمد",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1TXXlURGZNKwo4Ax6eGQIUx9VFOho_YqW/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "كلاميات الفصل التاسع (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1-mGjrSgTRBRNt0hsph4s-78sQwD6ZaGC/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "مسائل الفصل التاسع (عربي)",
        teacher: "دلير الخالدي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1-4llropFCDOFEimU1hRG5nubPoLirxEf/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  biology: {
    "chapter-1": [
      {
        label: "أحياء الفصل الأول",
        teacher: "نورا الدايني",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1Du_WnnBFVlcKyd1z0XuOyi_J1fvxzqW2/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "أحياء الفصل الثاني",
        teacher: "نورا الدايني",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1XXjqkgg168Q6a9Kth6_CAmvRSIlYOnza/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "أحياء الفصل الثالث",
        teacher: "نورا الدايني",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1fU4GomkG76rlxhXlobVT57NFrdaQu5to/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  islamic: {
    "unit-1": [
      {
        label: "ملزمة الإسلامية الكاملة 2027",
        teacher: "ساجد العكيلي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vWSmi1UByXk2QwKY0GXQ2YwBhCEkkH55/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-2": [
      {
        label: "ملزمة الإسلامية الكاملة 2027",
        teacher: "ساجد العكيلي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vWSmi1UByXk2QwKY0GXQ2YwBhCEkkH55/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-3": [
      {
        label: "ملزمة الإسلامية الكاملة 2027",
        teacher: "ساجد العكيلي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vWSmi1UByXk2QwKY0GXQ2YwBhCEkkH55/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-4": [
      {
        label: "ملزمة الإسلامية الكاملة 2027",
        teacher: "ساجد العكيلي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vWSmi1UByXk2QwKY0GXQ2YwBhCEkkH55/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "unit-5": [
      {
        label: "ملزمة الإسلامية الكاملة 2027",
        teacher: "ساجد العكيلي",
        year: "2027",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1vWSmi1UByXk2QwKY0GXQ2YwBhCEkkH55/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  french: {
    "old-curriculum/basic-booklet": [
      {
        label: "الملزمة الأساسية",
        teacher: "محمد علي الكناني",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1Fug5DYnGKkROOcMhNOiBCPTYpvhiSvrd/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية",
        teacher: "رنا زهير",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1l5jViEFCGXgA2wcYEs-RAfGp40sXzPoI/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
      {
        label: "الملزمة الأساسية",
        teacher: "عثمان النعيمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1icz6OkgxxPT8lbQhEifUhOW5VfPRFRdr/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "old-curriculum/old-ministerial": [
      {
        label: "وزاريات المنهج القديم مع الحلول",
        teacher: "عثمان النعيمي",
        parts: [
          {
            label: "الملزمة كاملة",
            url: "https://drive.google.com/file/d/1mFea6C1N9suWHXi3rOSOz9Ajk6bNZKCl/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
};

// 📘 ملازم المنهج العربي — خانة «الواجبات»
export const arabicCurriculumHomeworkNotes: NotesBySection = {};

export type NotesTrack = {
  slug: string;
  title: string;
  structure: typeof teacherStudyStructure;
  chapters: NotesBySection;
  homework: NotesBySection;
};

export const notesTracks: NotesTrack[] = [
  {
    slug: "teachers",
    title: "ملازم المتميزين",
    structure: teacherStudyStructure,
    chapters: chapterNotes,
    homework: homeworkNotes,
  },
  {
    slug: "arabic",
    title: "ملازم المنهج العربي",
    structure: teacherStudyStructure.map((item) =>
      item.slug === "french"
        ? {
            ...item,
            note: "لطلاب المتفوقين فقط",
          }
        : item,
    ),
    chapters: arabicCurriculumChapterNotes,
    homework: arabicCurriculumHomeworkNotes,
  },
];

const sharedArabicIndicatedLiterature: StudyResource[] = [
  {
    label: "كتاب الأدب المؤشر — المبدع في الأدب",
    teacher: "مهدي",
    year: "2027",
    parts: [
      {
        label: "الكتاب المؤشر كاملاً",
        url: "https://drive.google.com/file/d/10v_17yllz1j05v1UDEWLOZB6LR1850kW/view?usp=drivesdk",
        telegramUrl: "",
      },
    ],
  },
];

const sharedIslamicIndicatedBooks: Partial<Record<string, StudyResource[]>> = {
  "unit-1": [
    {
      label: "كتاب الإسلامية المؤشر — الوحدة الأولى",
      teacher: "محمد الجنائي",
      year: "2027",
      parts: [
        {
          label: "الكتاب المؤشر كاملاً",
          url: "https://drive.google.com/file/d/1IGUI0o8Ffa8eRZzIS6SWxkYhCe_WJOhc/view?usp=drivesdk",
          telegramUrl: "",
        },
      ],
    },
  ],
  "unit-2": [
    {
      label: "كتاب الإسلامية المؤشر — الوحدة الثانية",
      teacher: "محمد الجنائي",
      year: "2027",
      parts: [
        {
          label: "الكتاب المؤشر كاملاً",
          url: "https://drive.google.com/file/d/1hg_jqwhO-k8ek724GiLLC7OdZzgak2QZ/view?usp=drivesdk",
          telegramUrl: "",
        },
      ],
    },
  ],
  "unit-3": [
    {
      label: "كتاب الإسلامية المؤشر — الوحدة الثالثة",
      teacher: "محمد الجنائي",
      year: "2027",
      parts: [
        {
          label: "الكتاب المؤشر كاملاً",
          url: "https://drive.google.com/file/d/1mnTKbuEeIg8mDn58jYrV9ewX8p11ojPG/view?usp=drivesdk",
          telegramUrl: "",
        },
      ],
    },
  ],
  "unit-4": [
    {
      label: "كتاب الإسلامية المؤشر — الوحدة الرابعة",
      teacher: "محمد الجنائي",
      year: "2027",
      parts: [
        {
          label: "الكتاب المؤشر كاملاً",
          url: "https://drive.google.com/file/d/1FezLMSAsSNAj4DUbsFpxjTpXF1eCV6gr/view?usp=drivesdk",
          telegramUrl: "",
        },
      ],
    },
  ],
  "unit-5": [
    {
      label: "كتاب الإسلامية المؤشر — الوحدة الخامسة",
      teacher: "محمد الجنائي",
      year: "2027",
      parts: [
        {
          label: "الكتاب المؤشر كاملاً",
          url: "https://drive.google.com/file/d/1zYGBI2GUfxNmGS0ftrZtAYf9ZXgCvhy2/view?usp=drivesdk",
          telegramUrl: "",
        },
      ],
    },
  ],
};

// 📗 الكتب المؤشرة — المتميزين (خانة «الفصول»)
export const indicatedExcellenceChapterBooks: NotesBySection = {
  arabic: {
    "part-one/literature": sharedArabicIndicatedLiterature,
  },
  islamic: sharedIslamicIndicatedBooks,
  biology: {
    "chapter-1": [
      {
        label: "كتاب الأحياء المؤشر — الفصل الأول (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1_FuNX15WO37ARthNDSCWi9dz0Eg9wj6R/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "كتاب الأحياء المؤشر — الفصل الثاني (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1HIR1ee9I-yZUTmdYKc9JdQ_O1BD9K-kG/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  physics: {
    "chapter-1": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الأول (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1wDsvf61uvKYolmVNxzFK5_XIRmCbikjV/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الثاني (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1RDpvO8OuO27H0HDyZhjxxVLWpvqWv4iB/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الثالث (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1EtyI2vZ_DVACYS0opbHx5t40e7doJHsT/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-4": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الرابع (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1Vww_hnr6GH7_sU95fspAEDVQJPScmDTS/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-5": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الخامس (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1syqrV1mK9pAnvO-0AmmiMfS5CY_Ol1Fv/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-6": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل السادس (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1yf6EnUWkJ8q7QU06ZPM5BDdwlAFo0esj/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-7": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل السابع (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1UykYNeU1m4ROH-XbKfesQjeKChVE7wbX/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-8": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الثامن (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1ZLJpWneTT-zqa_Z_1a2BcTy6orMkM1JZ/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-9": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل التاسع (متميزين)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/16XR7hB3PRMX3C9Qxgmhj63hJuAYqi41G/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
};

// 📗 الكتب المؤشرة — المتميزين (خانة «الواجبات»)
export const indicatedExcellenceHomeworkBooks: NotesBySection = {};

// 📘 الكتب المؤشرة — المنهج العربي (خانة «الفصول»)
export const indicatedArabicChapterBooks: NotesBySection = {
  arabic: {
    "part-one/literature": sharedArabicIndicatedLiterature,
  },
  islamic: sharedIslamicIndicatedBooks,
  biology: {
    "chapter-1": [
      {
        label: "كتاب الأحياء المؤشر — الفصل الأول (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1RCo4WxKy-CjcSL7Jq8Pq8CTcst7YS7QN/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "كتاب الأحياء المؤشر — الفصل الثاني (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/141UlLxsFd7ZHB1aDZAhm1TSvISsHMRw8/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "كتاب الأحياء المؤشر — الفصل الثالث (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1YyXi8mMUuv5TvVAQoS49k1VLKdKW--5V/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
  physics: {
    "chapter-1": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الأول (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1JRIFKXWItc49PIMFW69qLjFasW1nO66m/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-2": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الثاني (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1PJmhJiACdRzKo5uFttmKd3FILUNFatc3/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-3": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الثالث (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1_E4GsMm0edvRejQwOcsi1_9t4f29lj9G/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-4": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الرابع (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1EocDOSNSkBPOUXiFnrZQYmMp-pBNMcH8/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-5": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الخامس (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1HnU4CB7KKhC2fQ4cXs1P0wCs8XemGBL2/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-6": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل السادس (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1eGYoJBslnApQg-ppD960nbQZqqzROMx7/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-7": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل السابع (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1GC9KImz-Tw0A_ETsWgOus0uyCZdOX-Tw/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-8": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل الثامن (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/1Y86SFV9PqHbrxHAekiR91zGOx6_ZvGKK/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
    "chapter-9": [
      {
        label: "كتاب الفيزياء المؤشر — الفصل التاسع (منهج عربي)",
        parts: [
          {
            label: "الكتاب المؤشر كاملاً",
            url: "https://drive.google.com/file/d/18CCscg_ETu-Op-1YDA7ixiH-q9L1e9HT/view?usp=drivesdk",
            telegramUrl: "",
          },
        ],
      },
    ],
  },
};

// 📘 الكتب المؤشرة — المنهج العربي (خانة «الواجبات»)
export const indicatedArabicHomeworkBooks: NotesBySection = {};

export const indicatedTracks: NotesTrack[] = [
  {
    slug: "teachers",
    title: "الكتب المؤشرة — المتميزين",
    structure: teacherStudyStructure,
    chapters: indicatedExcellenceChapterBooks,
    homework: indicatedExcellenceHomeworkBooks,
  },
  {
    slug: "arabic",
    title: "الكتب المؤشرة — المنهج العربي",
    structure: teacherStudyStructure.map((item) =>
      item.slug === "french"
        ? {
            ...item,
            note: "لطلاب المتفوقين فقط",
          }
        : item,
    ),
    chapters: indicatedArabicChapterBooks,
    homework: indicatedArabicHomeworkBooks,
  },
];

export function indicatedDisplaySections(
  subject: (typeof teacherStudyStructure)[number],
): TeacherStudySection[] {
  if (subject.slug !== "arabic") return subject.sections;
  return [
    { slug: "grammar", label: "القواعد" },
    { slug: "literature", label: "الأدب" },
  ];
}

function indicatedLookupKeys(subjectSlug: string, sectionKey: string): string[] {
  if (subjectSlug === "arabic") {
    if (sectionKey === "grammar" || sectionKey === "literature") {
      return [
        sectionKey,
        `part-one/${sectionKey}`,
        `part-two/${sectionKey}`,
        `${sectionKey}/part-one`,
        `${sectionKey}/part-two`,
      ];
    }
    if (sectionKey.includes("/")) {
      const [first, second] = sectionKey.split("/");
      const swapped = `${second}/${first}`;
      return swapped === sectionKey ? [sectionKey] : [sectionKey, swapped];
    }
  }
  return [sectionKey];
}

export function indicatedResourcesForKey(
  track: NotesTrack,
  subjectSlug: string,
  sectionKey: string,
): StudyResource[] {
  return indicatedLookupKeys(subjectSlug, sectionKey).flatMap((key) => [
    ...(track.chapters[subjectSlug]?.[key] ?? []),
    ...(track.homework[subjectSlug]?.[key] ?? []),
  ]);
}

export function indicatedChildrenForSection(
  track: NotesTrack,
  subjectSlug: string,
  section: TeacherStudySection,
): { slug: string; label: string }[] {
  return (section.children ?? []).filter(
    (child) =>
      indicatedResourcesForKey(track, subjectSlug, `${section.slug}/${child.slug}`).length > 0,
  );
}

export function indicatedSectionsForSubject(
  track: NotesTrack,
  subject: (typeof teacherStudyStructure)[number],
): TeacherStudySection[] {
  return indicatedDisplaySections(subject).filter((section) => {
    if (section.children?.length) {
      return indicatedChildrenForSection(track, subject.slug, section).length > 0;
    }
    return indicatedResourcesForKey(track, subject.slug, section.slug).length > 0;
  });
}

export function indicatedSubjectsForTrack(
  track: NotesTrack,
): (typeof teacherStudyStructure)[number][] {
  return track.structure.filter(
    (subject) => indicatedSectionsForSubject(track, subject).length > 0,
  );
}

// تبقى أسماء جميع المدرسين محفوظة أعلاه، لكن لا يظهر إلا من لديه ملزمة أو واجب.
// لإرجاع مدرس مخفي، أضف له ملزمة واحدة على الأقل في القسم نفسه.
export function teachersWithNotes(track: NotesTrack, subjectSlug: string): Teacher[] {
  return (subjectTeachers[subjectSlug] ?? []).filter((teacher) =>
    [track.chapters, track.homework].some((collection) =>
      Object.values(collection[subjectSlug] ?? {}).some((resources) =>
        resources?.some((resource) => resource.teacher === teacher.name),
      ),
    ),
  );
}

export function findTeacherWithNotes(
  track: NotesTrack,
  subjectSlug: string,
  teacherSlug: string,
): Teacher | undefined {
  return teachersWithNotes(track, subjectSlug).find((teacher) => teacher.slug === teacherSlug);
}

// 📢 إعلانات المدرسين: انسخ سطراً وعدّله لإضافة إعلان جديد، واحذفه لإزالة الإعلان.
export const teacherAds: {
  title: string;
  teacher: string;
  subject: string;
  body: string;
  telegram: string;
}[] = [
  // { title: "دورة الرياضيات المكثفة", teacher: "أ. أحمد", subject: "الرياضيات", body: "تفاصيل الإعلان هنا", telegram: "https://t.me/username" },
];

export type PartnerLink = {
  title: string;
  url: string;
  badge?: string;
};

export const partnersData = {
  iraqiStudentPortal: {
    title: "بوابة الطالب العراقي التعليمية",
    url: "https://t.me/IraqiStudentPortal",
  },
  dhs: {
    title: "قناة (DHS)",
    subtitle: "الشريك الدراسي الأبرز — مجتمع طلابي متكامل ومحتوى تعليمي موثوق",
    url: "https://t.me/a6th_dhs",
  },
  sessions: {
    title: "قناة السشنات",
    telegramUrl: "https://t.me/ii999uu",
    websiteUrl: "https://edu.zkkm.org/",
    summary:
      "بأفضل طريقة ممكن أن تعيشها من التجربة الدراسية، ليست فقط قناة بل مجتمع دراسي كامل، منتظم، وبدراسات علمية لإعطاء أفضل تجربة يمكن الحصول عليها.",
    shifts: [
      { emoji: "🌅", label: "الشفت الصباحي", time: "5:00 AM – 1:00 PM" },
      { emoji: "🌆", label: "الشفت المسائي", time: "1:00 PM – 9:00 PM" },
      { emoji: "🌙", label: "الشفت الليلي", time: "9:00 PM – 5:00 AM" },
    ],
  },
  ministerialChannels: [
    { title: "وزاريات التربية الإسلامية", url: "https://t.me/IMEQ_Islamic" },
    { title: "وزاريات اللغة العربية", url: "https://t.me/IMEQ_Arabic" },
    { title: "وزاريات اللغة الإنكليزية", url: "https://t.me/IMEQ_English" },
    { title: "وزاريات الأحياء", url: "https://t.me/IMEQ_Biology" },
    { title: "وزاريات الرياضيات", url: "https://t.me/IMEQ_Mathematics" },
    { title: "وزاريات الكيمياء", url: "https://t.me/IMEQ_Chemistry" },
    { title: "وزاريات الفيزياء", url: "https://t.me/IMEQ_Physics" },
    { title: "وزاريات اللغة الفرنسية", url: "https://t.me/IMEQ_French" },
    { title: "وزاريات التاريخ", url: "https://t.me/IMEQ_History" },
  ] satisfies PartnerLink[],
  crossroads: {
    title: "مفترق الطرق",
    telegramUrl: "https://t.me/Crossroadsy",
    websiteUrl: "https://crosroads.netlify.app",
    botUrl: "https://t.me/cross_roads_team_bot",
    ideaText: "مفترق الطرق هو تيم تطوعي يهدف إلى دعم أفكار الشباب من خلال الفعاليات المتنوعة.",
  },
};
