import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpenText,
  Check,
  Eraser,
  Pin,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { playWorkspaceTick } from "@/lib/action-sound";
import {
  countWordsAndChars,
  createWorkspaceId,
  NOTE_SUBJECT_TAGS,
  readStudyNotes,
  saveStudyNotes,
  sortStudyNotes,
  type StudyNote,
  type SubjectTagId,
} from "@/lib/study-workspace-storage";
import {
  applySmartAutoCorrect,
  getWorkspaceFont,
  readWorkspaceTextPrefs,
  saveWorkspaceTextPrefs,
  WORKSPACE_FONTS,
  type WorkspaceFontId,
  type WorkspaceTextPrefs,
} from "@/lib/study-workspace-text";

function createEmptyNote(): StudyNote {
  return {
    id: createWorkspaceId("note"),
    title: "",
    body: "",
    subject: "general",
    pinned: false,
    updatedAt: Date.now(),
  };
}

interface AutoCorrectUndoHint {
  noteId: string;
  field: "title" | "body";
  undoValue: string;
  reason: string;
}

export function StudyWorkspaceNotes() {
  const [notes, setNotes] = useState<StudyNote[]>(() => {
    const existing = readStudyNotes();
    return existing.length > 0 ? existing : [createEmptyNote()];
  });
  const [activeId, setActiveId] = useState<string>(() => {
    const existing = readStudyNotes();
    return existing[0]?.id ?? notes[0]?.id ?? "";
  });
  const [textPrefs, setTextPrefs] = useState<WorkspaceTextPrefs>(() => readWorkspaceTextPrefs());
  const [showDictionary, setShowDictionary] = useState(false);
  const [newTrigger, setNewTrigger] = useState("");
  const [newReplacement, setNewReplacement] = useState("");
  const [undoHint, setUndoHint] = useState<AutoCorrectUndoHint | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const saveTimerRef = useRef<number | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const composingRef = useRef(false);
  const initialMountRef = useRef(true);

  const sortedNotes = useMemo(() => sortStudyNotes(notes), [notes]);
  const activeNote = useMemo(
    () => sortedNotes.find((n) => n.id === activeId) ?? sortedNotes[0] ?? null,
    [sortedNotes, activeId],
  );
  const activeFont = useMemo(() => getWorkspaceFont(textPrefs.fontId), [textPrefs.fontId]);

  useEffect(() => {
    saveStudyNotes(sortedNotes);
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return;
    }
    setJustSaved(true);
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      setJustSaved(false);
      saveTimerRef.current = null;
    }, 1500);
  }, [sortedNotes]);

  useEffect(() => {
    saveWorkspaceTextPrefs(textPrefs);
  }, [textPrefs]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const showAutoCorrectUndoHint = (hint: AutoCorrectUndoHint) => {
    setUndoHint(hint);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setUndoHint(null);
      undoTimerRef.current = null;
    }, 6500);
  };

  const handleCreateNote = () => {
    const fresh = createEmptyNote();
    setNotes((prev) => sortStudyNotes([fresh, ...prev]));
    setActiveId(fresh.id);
    setUndoHint(null);
    playWorkspaceTick("tool");
  };

  const handleUpdateActive = (
    patch: Partial<Pick<StudyNote, "title" | "body" | "subject" | "pinned">>,
  ) => {
    if (!activeNote) return;
    setNotes((prev) =>
      sortStudyNotes(
        prev.map((item) =>
          item.id === activeNote.id ? { ...item, ...patch, updatedAt: Date.now() } : item,
        ),
      ),
    );
  };

  const handleTextFieldChange = (field: "title" | "body", nextRaw: string) => {
    if (!activeNote) return;
    const prevRaw = activeNote[field];

    if (composingRef.current) {
      handleUpdateActive({ [field]: nextRaw });
      return;
    }

    const result = applySmartAutoCorrect(
      prevRaw,
      nextRaw,
      textPrefs.shortcuts,
      textPrefs.smartAutoCorrect,
    );
    handleUpdateActive({ [field]: result.value });

    if (result.corrected) {
      showAutoCorrectUndoHint({
        noteId: activeNote.id,
        field,
        undoValue: result.undoValue,
        reason: result.reason,
      });
    } else if (undoHint && undoHint.noteId === activeNote.id && undoHint.field === field) {
      setUndoHint(null);
    }
  };

  const handleUndoAutoCorrect = () => {
    if (!undoHint || !activeNote || undoHint.noteId !== activeNote.id) return;
    handleUpdateActive({ [undoHint.field]: undoHint.undoValue });
    setUndoHint(null);
    playWorkspaceTick("tool");
  };

  const handleTogglePin = (noteId: string) => {
    setNotes((prev) =>
      sortStudyNotes(
        prev.map((item) => (item.id === noteId ? { ...item, pinned: !item.pinned } : item)),
      ),
    );
    playWorkspaceTick("pin");
  };

  const handleDeleteNote = (noteId: string) => {
    setNotes((prev) => {
      const remaining = prev.filter((item) => item.id !== noteId);
      const firstRemaining = remaining[0];
      if (!firstRemaining) {
        const replacement = createEmptyNote();
        setActiveId(replacement.id);
        return [replacement];
      }
      if (activeId === noteId) {
        setActiveId(firstRemaining.id);
      }
      return sortStudyNotes(remaining);
    });
    if (undoHint?.noteId === noteId) {
      setUndoHint(null);
    }
    playWorkspaceTick("tool");
  };

  const handleAddShortcut = () => {
    const cleanTrigger = newTrigger.trim().replace(/\s+/g, "");
    const cleanReplacement = newReplacement.trim();
    if (!cleanTrigger || !cleanReplacement) return;
    setTextPrefs((prev) => {
      const filtered = prev.shortcuts.filter((r) => r.trigger !== cleanTrigger);
      return {
        ...prev,
        shortcuts: [{ trigger: cleanTrigger, replacement: cleanReplacement }, ...filtered],
      };
    });
    setNewTrigger("");
    setNewReplacement("");
    playWorkspaceTick("tool");
  };

  const handleRemoveShortcut = (trigger: string) => {
    setTextPrefs((prev) => ({
      ...prev,
      shortcuts: prev.shortcuts.filter((r) => r.trigger !== trigger),
    }));
    playWorkspaceTick("tool");
  };

  const stats = activeNote
    ? countWordsAndChars(activeNote.title, activeNote.body)
    : { words: 0, chars: 0 };

  return (
    <div className="grid h-full min-h-0 gap-4 lg:grid-cols-12" dir="rtl">
      {/* Multi-Note Cards Sidebar */}
      <aside className="flex min-h-0 flex-col gap-2.5 lg:col-span-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-muted-foreground tabular-nums">
            الملاحظات ({sortedNotes.length})
          </p>
          <button
            type="button"
            onClick={handleCreateNote}
            className="btn-brand !rounded-xl !px-3 !py-1.5 text-xs whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ملاحظة جديدة</span>
          </button>
        </div>

        <div className="flex max-h-48 gap-2.5 overflow-x-auto pb-1 lg:max-h-none lg:flex-1 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:pl-1">
          {sortedNotes.map((note) => {
            const isSelected = activeNote?.id === note.id;
            const subjectMeta = NOTE_SUBJECT_TAGS.find((t) => t.id === note.subject) ??
              NOTE_SUBJECT_TAGS[0] ?? { id: "general", label: "عام", dotColor: "#64748B" };
            const displayTitle = note.title.trim() || "ملاحظة بدون عنوان";
            const previewLine = note.body.trim() || "ابدأ بكتابة ملخصك أو مسألتك هنا...";

            return (
              <div
                key={note.id}
                role="button"
                tabIndex={0}
                aria-current={isSelected ? "true" : undefined}
                onClick={() => {
                  setActiveId(note.id);
                  setUndoHint(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveId(note.id);
                    setUndoHint(null);
                  }
                }}
                className={`studio-squircle group relative flex w-56 shrink-0 cursor-pointer flex-col justify-between gap-2 border p-3.5 text-right transition lg:w-full ${
                  isSelected
                    ? "border-primary/80 bg-secondary/80 shadow-sm"
                    : "border-border/75 bg-card/85 hover:border-primary/45"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: subjectMeta.dotColor }}
                      />
                      <span>{subjectMeta.label}</span>
                      {note.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-primary">مثبتة</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 truncate font-display text-sm font-extrabold text-foreground">
                      {displayTitle}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      aria-label={note.pinned ? "إلغاء تثبيت الملاحظة" : "تثبيت الملاحظة"}
                      aria-pressed={note.pinned}
                      title={note.pinned ? "إلغاء التثبيت" : "تثبيت في الأعلى"}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTogglePin(note.id);
                      }}
                      className="soft-diamond-utility h-7 w-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span
                        className={`soft-diamond rotate-45 h-[72%] w-[72%] ${
                          note.pinned
                            ? "soft-diamond-primary-soft"
                            : "soft-diamond-muted text-muted-foreground"
                        }`}
                      >
                        <span className="soft-diamond-icon -rotate-45">
                          <Pin className="h-3 w-3" aria-hidden="true" />
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`حذف ${displayTitle}`}
                      title="حذف الملاحظة"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteNote(note.id);
                      }}
                      className="soft-diamond-utility h-7 w-7 text-muted-foreground hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="soft-diamond soft-diamond-muted rotate-45 h-[72%] w-[72%] hover:border-destructive/50">
                        <span className="soft-diamond-icon -rotate-45">
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </span>
                      </span>
                    </button>
                  </div>
                </div>

                <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {previewLine}
                </p>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Active Minimal Bilingual RTL/LTR Editor */}
      {activeNote && (
        <div className="studio-squircle studio-glass flex min-h-[20rem] flex-col border border-border/80 p-4 shadow-sm sm:p-5 lg:col-span-8">
          {/* Subject Tag Bar + Multi-Font Picker + Smart Auto-Correct + Save Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="note-subject-select"
                  className="text-xs font-bold text-muted-foreground"
                >
                  المادة:
                </label>
                <select
                  id="note-subject-select"
                  value={activeNote.subject}
                  onChange={(e) => {
                    handleUpdateActive({ subject: e.target.value as SubjectTagId });
                    playWorkspaceTick("tool");
                  }}
                  className="rounded-xl border border-border/80 bg-background/90 px-2.5 py-1 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                >
                  {NOTE_SUBJECT_TAGS.map((tag) => (
                    <option key={tag.id} value={tag.id}>
                      {tag.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <Type className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <select
                  aria-label="خط الملاحظات"
                  title="اختيار الخط العربي والإنجليزي"
                  value={textPrefs.fontId}
                  onChange={(e) => {
                    setTextPrefs((prev) => ({
                      ...prev,
                      fontId: e.target.value as WorkspaceFontId,
                    }));
                    playWorkspaceTick("tool");
                  }}
                  className="rounded-xl border border-border/80 bg-background/90 px-2.5 py-1 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                >
                  {WORKSPACE_FONTS.map((font) => (
                    <option key={font.id} value={font.id}>
                      {font.label} · {font.pairing}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
              <button
                type="button"
                aria-label="التصحيح الذكي"
                aria-pressed={textPrefs.smartAutoCorrect}
                title="تفعيل التصحيح الذكي والاختصارات الدراسية"
                onClick={() => {
                  setTextPrefs((prev) => ({
                    ...prev,
                    smartAutoCorrect: !prev.smartAutoCorrect,
                  }));
                  playWorkspaceTick("tool");
                }}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                  textPrefs.smartAutoCorrect
                    ? "border-primary/50 bg-primary/15 text-primary shadow-sm"
                    : "border-border/75 bg-background/70 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تصحيح ذكي</span>
              </button>

              <button
                type="button"
                aria-expanded={showDictionary}
                aria-label="قاموس الاختصارات"
                title="تعديل قاموس الاختصارات المحلي"
                onClick={() => {
                  setShowDictionary((prev) => !prev);
                  playWorkspaceTick("tool");
                }}
                className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-xs font-bold transition ${
                  showDictionary
                    ? "border-primary/45 bg-secondary text-primary"
                    : "border-border/75 bg-background/70 text-muted-foreground hover:text-foreground"
                }`}
              >
                <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>القاموس</span>
              </button>

              <span
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-1 transition-opacity duration-300 ${
                  justSaved ? "text-primary opacity-100" : "opacity-65"
                }`}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تم الحفظ محلياً</span>
              </span>

              {(activeNote.title || activeNote.body) && (
                <button
                  type="button"
                  onClick={() => {
                    handleUpdateActive({ title: "", body: "" });
                    setUndoHint(null);
                    playWorkspaceTick("tool");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <Eraser className="h-3 w-3" aria-hidden="true" />
                  <span>إفراغ</span>
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Local Shortcut Dictionary Editor */}
          {showDictionary && (
            <div className="mt-3 rounded-2xl border border-border/80 bg-background/75 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-foreground">
                  قاموس الاختصارات الدراسية المحلي (يعمل عند تفعيل التصحيح الذكي)
                </p>
                <button
                  type="button"
                  aria-label="إغلاق القاموس"
                  onClick={() => setShowDictionary(false)}
                  className="grid h-6 w-6 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  dir="auto"
                  value={newTrigger}
                  onChange={(e) => setNewTrigger(e.target.value)}
                  placeholder="الاختصار (مثلاً: س/)"
                  aria-label="الاختصار"
                  maxLength={24}
                  className="w-32 rounded-xl border border-border/80 bg-card px-2.5 py-1 text-xs text-foreground placeholder:text-muted-foreground/65 focus:border-primary focus:outline-none"
                />
                <input
                  type="text"
                  dir="auto"
                  value={newReplacement}
                  onChange={(e) => setNewReplacement(e.target.value)}
                  placeholder="النص الكامل (مثلاً: السؤال:)"
                  aria-label="النص الكامل"
                  maxLength={120}
                  className="min-w-[10rem] flex-1 rounded-xl border border-border/80 bg-card px-2.5 py-1 text-xs text-foreground placeholder:text-muted-foreground/65 focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddShortcut}
                  className="btn-brand !rounded-xl !px-3 !py-1 text-xs"
                >
                  إضافة اختصار
                </button>
              </div>

              <div className="mt-2.5 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                {textPrefs.shortcuts.map((rule) => (
                  <span
                    key={rule.trigger}
                    className="inline-flex items-center gap-1 rounded-xl border border-border/75 bg-card px-2 py-0.5 text-[11px] font-medium text-foreground"
                  >
                    <code dir="auto" className="font-bold text-primary">
                      {rule.trigger}
                    </code>
                    <span aria-hidden="true" className="text-muted-foreground">
                      ←
                    </span>
                    <span dir="auto">{rule.replacement}</span>
                    <button
                      type="button"
                      aria-label={`إزالة اختصار ${rule.trigger}`}
                      onClick={() => handleRemoveShortcut(rule.trigger)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <input
            type="text"
            dir="auto"
            spellCheck
            autoCorrect="on"
            autoCapitalize="sentences"
            value={activeNote.title}
            maxLength={120}
            aria-label="عنوان الملاحظة"
            placeholder="عنوان الملاحظة (مثلاً: قوانين الفصل الأول فيزياء)..."
            style={{ fontFamily: activeFont.cssFamily }}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={() => {
              composingRef.current = false;
            }}
            onChange={(e) => handleTextFieldChange("title", e.target.value)}
            className="mt-3 w-full border-0 bg-transparent text-lg font-extrabold text-foreground placeholder:text-muted-foreground/60 focus:outline-none sm:text-xl"
          />

          <textarea
            dir="auto"
            spellCheck
            autoCorrect="on"
            autoCapitalize="sentences"
            value={activeNote.body}
            maxLength={8000}
            aria-label="نص الملاحظة"
            placeholder="دوّن أفكارك، القوانين، أو الأسئلة المهمة بالعربية أو الإنجليزية هنا..."
            style={{ fontFamily: activeFont.cssFamily }}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={() => {
              composingRef.current = false;
            }}
            onChange={(e) => handleTextFieldChange("body", e.target.value)}
            className="mt-3 min-h-[12rem] w-full flex-1 resize-none border-0 bg-transparent text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none sm:text-base"
          />

          {undoHint && undoHint.noteId === activeNote.id && (
            <div
              role="status"
              aria-live="polite"
              className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-primary/35 bg-primary/10 px-3 py-1.5 text-xs"
            >
              <span className="font-medium text-foreground">{undoHint.reason}</span>
              <button
                type="button"
                onClick={handleUndoAutoCorrect}
                className="inline-flex items-center gap-1 rounded-lg bg-card px-2 py-0.5 font-bold text-primary shadow-sm transition hover:bg-secondary"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>تراجع عن التصحيح</span>
              </button>
            </div>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-xs font-medium text-muted-foreground tabular-nums">
            <span>
              {stats.words} كلمة <span aria-hidden="true">·</span> {stats.chars} حرف
            </span>
            <span>محفوظة على جهازك فقط</span>
          </div>
        </div>
      )}
    </div>
  );
}
