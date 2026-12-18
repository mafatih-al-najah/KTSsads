import { z } from "zod";
import { supabaseClient, type TreeOrnamentRow } from "@/lib/supabaseClient";

export const TREE_IDS = ["tree-1", "tree-2", "tree-3", "tree-4"] as const;
export type TreeId = (typeof TREE_IDS)[number];

export type TreeIndex = 0 | 1 | 2 | 3;

export type TreeSpec = {
  id: TreeId;
  index: TreeIndex;
  title: string;
  subtitle: string;
  maxOrnaments: number;
};

export const MAX_ORNAMENTS_PER_TREE = 40;
export const MAX_ORNAMENTS_PER_DEVICE = 3;
export const STUDENT_NAME_MAX_LENGTH = 40;
export const DEFAULT_STUDENT_NAME = "طالب في مفاتيح النجاح";

export const TREE_SPECS: readonly TreeSpec[] = [
  {
    id: "tree-1",
    index: 0,
    title: "الصنوبر الملكي",
    subtitle: "متوازنة بكثافة شتوية",
    maxOrnaments: MAX_ORNAMENTS_PER_TREE,
  },
  {
    id: "tree-2",
    index: 1,
    title: "الأرزة المائلة",
    subtitle: "بتموّج نسيم الشتاء",
    maxOrnaments: MAX_ORNAMENTS_PER_TREE,
  },
  {
    id: "tree-3",
    index: 2,
    title: "سرو الشمال",
    subtitle: "طويلة بتاجٍ ثلجي",
    maxOrnaments: MAX_ORNAMENTS_PER_TREE,
  },
  {
    id: "tree-4",
    index: 3,
    title: "صنوبر الدفء",
    subtitle: "عريضة بأغصان ناعمة",
    maxOrnaments: MAX_ORNAMENTS_PER_TREE,
  },
] as const;

export function treeIndexToId(index: number): TreeId {
  if (index === 1) return "tree-2";
  if (index === 2) return "tree-3";
  if (index === 3) return "tree-4";
  return "tree-1";
}

export function treeIdToIndex(treeId: TreeId): TreeIndex {
  if (treeId === "tree-2") return 1;
  if (treeId === "tree-3") return 2;
  if (treeId === "tree-4") return 3;
  return 0;
}

export const TREE_ORNAMENT_TYPES = [
  "ball",
  "gift",
  "bell",
  "ribbon",
  "star",
  "candy",
  "snowflake",
  "sock",
] as const;
export type TreeOrnamentType = (typeof TREE_ORNAMENT_TYPES)[number];

export const TREE_ORNAMENT_LABELS: Record<TreeOrnamentType, string> = {
  ball: "كرة",
  gift: "هدية",
  bell: "جرس",
  ribbon: "فيونكة",
  star: "نجمة",
  candy: "حلوى",
  snowflake: "ثلجية",
  sock: "جورب",
};

export const TREE_ORNAMENT_COLORS = [
  "#E8B948", // Warm gold
  "#C83E4D", // Cranberry red
  "#F8FAFC", // Pearl white
  "#7DD3FC", // Ice light blue
  "#4ADE80", // Emerald green
] as const;
export type TreeOrnamentColor = (typeof TREE_ORNAMENT_COLORS)[number];

export const TREE_ORNAMENT_COLOR_LABELS: Record<TreeOrnamentColor, string> = {
  "#E8B948": "ذهبي دافئ",
  "#C83E4D": "أحمر احتفالي",
  "#F8FAFC": "أبيض لؤلؤي",
  "#7DD3FC": "أزرق فاتح",
  "#4ADE80": "أخضر زمردي",
};

export const TREE_MY_ORNAMENT_IDS_KEY = "kts_my_ornament_ids";
export const TREE_DECORATED_STORAGE_KEY = TREE_MY_ORNAMENT_IDS_KEY;
export const LEGACY_TREE_DECORATED_STORAGE_KEY = "kts_christmas_tree_decorated_v1";
export const TREE_CLIENT_TOKEN_KEY = "kts_tree_client_token_v1";
export const TREE_FALLBACK_ORNAMENTS_KEY = "kts_christmas_tree_fallback_ornaments_v1";
export const MAX_RENDERED_TREE_ORNAMENTS = TREE_IDS.length * MAX_ORNAMENTS_PER_TREE;

export const treeOrnamentSchema = z.object({
  id: z.string().min(1).max(128),
  tree_index: z.number().int().min(0).max(3).default(0),
  tree_id: z.enum(TREE_IDS).default("tree-1"),
  x: z.number().finite().min(28).max(192),
  y: z.number().finite().min(30).max(230),
  type: z.enum(TREE_ORNAMENT_TYPES),
  color: z.enum(TREE_ORNAMENT_COLORS),
  student_name: z.string().min(1).max(STUDENT_NAME_MAX_LENGTH).default(DEFAULT_STUDENT_NAME),
  created_at: z.string().min(1),
});

export type TreeOrnament = z.infer<typeof treeOrnamentSchema>;

export const TREE_VIEWBOX_WIDTH = 220;
export const TREE_VIEWBOX_HEIGHT = 276;

type CanopyTier = {
  topY: number;
  bottomY: number;
  maxHalf: number;
  centerX?: number;
};

const CANOPY_TIERS_BY_TREE: Record<TreeId, readonly CanopyTier[]> = {
  "tree-1": [
    { topY: 29, bottomY: 83, maxHalf: 24, centerX: 110 },
    { topY: 50, bottomY: 117.5, maxHalf: 35, centerX: 110 },
    { topY: 74, bottomY: 153.5, maxHalf: 47, centerX: 110 },
    { topY: 102, bottomY: 190.5, maxHalf: 59, centerX: 110 },
    { topY: 132, bottomY: 229, maxHalf: 70, centerX: 110 },
  ],
  "tree-2": [
    { topY: 33, bottomY: 88, maxHalf: 24, centerX: 120 },
    { topY: 58, bottomY: 128, maxHalf: 36, centerX: 116 },
    { topY: 92, bottomY: 170, maxHalf: 49, centerX: 112 },
    { topY: 132, bottomY: 220, maxHalf: 62, centerX: 108 },
  ],
  "tree-3": [
    { topY: 24, bottomY: 72, maxHalf: 18, centerX: 110 },
    { topY: 44, bottomY: 102, maxHalf: 25, centerX: 110 },
    { topY: 70, bottomY: 134, maxHalf: 33, centerX: 110 },
    { topY: 98, bottomY: 168, maxHalf: 41, centerX: 110 },
    { topY: 128, bottomY: 202, maxHalf: 49, centerX: 110 },
    { topY: 160, bottomY: 226, maxHalf: 56, centerX: 110 },
  ],
  "tree-4": [
    { topY: 40, bottomY: 100, maxHalf: 30, centerX: 110 },
    { topY: 72, bottomY: 146, maxHalf: 46, centerX: 110 },
    { topY: 110, bottomY: 190, maxHalf: 62, centerX: 110 },
    { topY: 148, bottomY: 226, maxHalf: 76, centerX: 110 },
  ],
};

export function sanitizeStudentName(raw?: string | null): string {
  if (!raw) return DEFAULT_STUDENT_NAME;
  const cleaned = raw
    .replace(/<[^>]*>/g, " ")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return DEFAULT_STUDENT_NAME;
  return cleaned.slice(0, STUDENT_NAME_MAX_LENGTH);
}

export function getTreeCanopyBoundsAtY(
  y: number,
  treeId: TreeId = "tree-1",
): { minX: number; maxX: number } {
  const tiers = CANOPY_TIERS_BY_TREE[treeId] ?? CANOPY_TIERS_BY_TREE["tree-1"];
  const minTierY = Math.max(36, (tiers[0]?.topY ?? 29) + 10);
  const maxTierY = Math.min(220, (tiers[tiers.length - 1]?.bottomY ?? 229) - 10);
  const clampedY = Math.min(maxTierY, Math.max(minTierY, y));

  let bestMinX = 104;
  let bestMaxX = 116;
  let bestSpan = 0;

  for (const tier of tiers) {
    if (clampedY >= tier.topY && clampedY <= tier.bottomY) {
      const progress = (clampedY - tier.topY) / (tier.bottomY - tier.topY);
      const half = Math.max(6, progress * (tier.maxHalf - 6));
      const cx = tier.centerX ?? 110;
      if (half * 2 > bestSpan) {
        bestSpan = half * 2;
        bestMinX = cx - half;
        bestMaxX = cx + half;
      }
    }
  }

  return {
    minX: Number(bestMinX.toFixed(2)),
    maxX: Number(bestMaxX.toFixed(2)),
  };
}

export function clampPointToTreeCanopy(
  x: number,
  y: number,
  treeId: TreeId = "tree-1",
): { x: number; y: number } {
  const tiers = CANOPY_TIERS_BY_TREE[treeId] ?? CANOPY_TIERS_BY_TREE["tree-1"];
  const minY = Math.max(36, (tiers[0]?.topY ?? 29) + 10);
  const maxY = Math.min(220, (tiers[tiers.length - 1]?.bottomY ?? 229) - 10);
  const clampedY = Number(Math.min(maxY, Math.max(minY, y)).toFixed(2));
  const { minX, maxX } = getTreeCanopyBoundsAtY(clampedY, treeId);
  const clampedX = Number(Math.min(maxX, Math.max(minX, x)).toFixed(2));
  return { x: clampedX, y: clampedY };
}

export function pickRandomOrnamentSpec(): {
  type: TreeOrnamentType;
  color: TreeOrnamentColor;
} {
  const type =
    TREE_ORNAMENT_TYPES[Math.floor(Math.random() * TREE_ORNAMENT_TYPES.length)] ?? "ball";
  const color =
    TREE_ORNAMENT_COLORS[Math.floor(Math.random() * TREE_ORNAMENT_COLORS.length)] ?? "#E8B948";
  return { type, color };
}

export function pickOrnamentPointFromIndex(
  seed: number,
  treeId: TreeId = "tree-1",
): { x: number; y: number } {
  const y = 66 + ((seed * 29) % 136);
  const { minX, maxX } = getTreeCanopyBoundsAtY(y, treeId);
  const span = Math.max(4, maxX - minX);
  const ratio = ((seed * 47 + 19) % 100) / 100;
  return clampPointToTreeCanopy(minX + span * ratio, y, treeId);
}

export function normalizeTreeOrnamentRow(raw: {
  id?: unknown;
  tree_index?: unknown;
  tree_id?: unknown;
  x?: unknown;
  y?: unknown;
  type?: unknown;
  color?: unknown;
  student_name?: unknown;
  created_at?: unknown;
}): TreeOrnament | null {
  let resolvedIndex: number | undefined;
  if (typeof raw.tree_index === "number" && Number.isInteger(raw.tree_index)) {
    if (raw.tree_index >= 0 && raw.tree_index <= 3) {
      resolvedIndex = raw.tree_index;
    }
  } else if (typeof raw.tree_index === "string" && /^[0-3]$/.test(raw.tree_index.trim())) {
    resolvedIndex = Number(raw.tree_index.trim());
  }

  let resolvedTreeId: TreeId;
  if (resolvedIndex !== undefined) {
    resolvedTreeId = treeIndexToId(resolvedIndex);
  } else if (typeof raw.tree_id === "string" && TREE_IDS.includes(raw.tree_id as TreeId)) {
    resolvedTreeId = raw.tree_id as TreeId;
    resolvedIndex = treeIdToIndex(resolvedTreeId);
  } else {
    resolvedIndex = 0;
    resolvedTreeId = "tree-1";
  }

  const parsed = treeOrnamentSchema.safeParse({
    id: raw.id,
    tree_index: resolvedIndex,
    tree_id: resolvedTreeId,
    x: typeof raw.x === "number" ? raw.x : Number(raw.x),
    y: typeof raw.y === "number" ? raw.y : Number(raw.y),
    type: raw.type,
    color: raw.color,
    student_name:
      typeof raw.student_name === "string"
        ? sanitizeStudentName(raw.student_name)
        : DEFAULT_STUDENT_NAME,
    created_at: raw.created_at,
  });
  return parsed.success ? parsed.data : null;
}

function parseStoredIdsRaw(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
    }
    if (parsed && typeof parsed === "object") {
      const record = parsed as { ids?: unknown; id?: unknown };
      if (Array.isArray(record.ids)) {
        return record.ids.filter(
          (item): item is string => typeof item === "string" && item.length > 0,
        );
      }
      if (typeof record.id === "string" && record.id.length > 0) {
        return [record.id];
      }
    }
    return [];
  } catch {
    return [];
  }
}

export function getDeviceDecoratedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const primary = parseStoredIdsRaw(window.localStorage.getItem(TREE_MY_ORNAMENT_IDS_KEY));
    if (primary.length > 0) {
      return primary.slice(-MAX_ORNAMENTS_PER_DEVICE);
    }
    const legacy = parseStoredIdsRaw(
      window.localStorage.getItem(LEGACY_TREE_DECORATED_STORAGE_KEY),
    );
    if (legacy.length > 0) {
      const sliced = legacy.slice(-MAX_ORNAMENTS_PER_DEVICE);
      window.localStorage.setItem(TREE_MY_ORNAMENT_IDS_KEY, JSON.stringify(sliced));
      return sliced;
    }
    return [];
  } catch {
    return [];
  }
}

export function getDeviceDecoratedCount(): number {
  return Math.min(MAX_ORNAMENTS_PER_DEVICE, getDeviceDecoratedIds().length);
}

export function getRemainingDeviceOrnaments(): number {
  return Math.max(0, MAX_ORNAMENTS_PER_DEVICE - getDeviceDecoratedCount());
}

export function hasDeviceDecoratedTree(): boolean {
  return getRemainingDeviceOrnaments() === 0;
}

export function markDeviceDecoratedTree(ornamentId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const existing = getDeviceDecoratedIds().filter((id) => id !== ornamentId);
    const next = [...existing, ornamentId].slice(-MAX_ORNAMENTS_PER_DEVICE);
    window.localStorage.setItem(TREE_MY_ORNAMENT_IDS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function unmarkDeviceDecoratedTree(ornamentId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const next = getDeviceDecoratedIds().filter((id) => id !== ornamentId);
    window.localStorage.setItem(TREE_MY_ORNAMENT_IDS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function getOrCreateTreeClientToken(): string {
  const fallback = "anonymous-device-token";
  if (typeof window === "undefined") return fallback;
  try {
    const existing = window.localStorage.getItem(TREE_CLIENT_TOKEN_KEY)?.trim();
    if (existing && existing.length >= 16 && existing.length <= 128) {
      return existing;
    }
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `tok-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(TREE_CLIENT_TOKEN_KEY, generated);
    return generated;
  } catch {
    return fallback;
  }
}

const TREE_ORNAMENT_COLUMNS_V2 = "id, tree_index, x, y, type, color, student_name, created_at";
const TREE_ORNAMENT_COLUMNS_V1 = "id, tree_id, x, y, type, color, created_at";
const TREE_ORNAMENT_COLUMNS_LEGACY = "id, x, y, type, color, created_at";

function isMissingTreeTableOrSchemaError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (
    error.code === "PGRST205" ||
    error.code === "PGRST204" ||
    error.code === "PGRST202" ||
    error.code === "42P01" ||
    error.code === "42703" ||
    error.code === "42883" ||
    error.code === "23514" ||
    error.code === "42501"
  ) {
    return true;
  }
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("does not exist") ||
    msg.includes("could not find the table") ||
    msg.includes("could not find the function") ||
    msg.includes("could not find the") ||
    msg.includes("check constraint") ||
    msg.includes("permission denied")
  );
}

function readFallbackTreeOrnaments(): TreeOrnament[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(TREE_FALLBACK_ORNAMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeTreeOrnamentRow(item as Partial<TreeOrnamentRow>))
      .filter((item): item is TreeOrnament => item !== null)
      .slice(-MAX_RENDERED_TREE_ORNAMENTS);
  } catch {
    return [];
  }
}

function writeFallbackTreeOrnament(ornament: TreeOrnament): void {
  if (typeof window === "undefined") return;
  try {
    const existing = readFallbackTreeOrnaments().filter((item) => item.id !== ornament.id);
    const next = [...existing, ornament].slice(-MAX_RENDERED_TREE_ORNAMENTS);
    window.localStorage.setItem(TREE_FALLBACK_ORNAMENTS_KEY, JSON.stringify(next));
  } catch {
    /* Storage may be unavailable in restricted embeds. */
  }
}

function removeFallbackTreeOrnament(ornamentId: string): void {
  if (typeof window === "undefined") return;
  try {
    const next = readFallbackTreeOrnaments().filter((item) => item.id !== ornamentId);
    window.localStorage.setItem(TREE_FALLBACK_ORNAMENTS_KEY, JSON.stringify(next));
  } catch {
    /* Storage may be unavailable in restricted embeds. */
  }
}

function createLocalOrnament(input: {
  tree_index: TreeIndex;
  tree_id: TreeId;
  x: number;
  y: number;
  type: TreeOrnamentType;
  color: TreeOrnamentColor;
  student_name: string;
}): TreeOrnament {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    tree_index: input.tree_index,
    tree_id: input.tree_id,
    x: input.x,
    y: input.y,
    type: input.type,
    color: input.color,
    student_name: input.student_name,
    created_at: new Date().toISOString(),
  };
}

export async function fetchTreeOrnaments(): Promise<TreeOrnament[]> {
  try {
    let { data, error } = await supabaseClient
      .from("tree_ornaments")
      .select(TREE_ORNAMENT_COLUMNS_V2)
      .order("created_at", { ascending: true })
      .limit(MAX_RENDERED_TREE_ORNAMENTS);

    // Gracefully support older table schemas if new columns haven't been migrated yet
    if (error && (error.code === "42703" || error.code === "PGRST204" || error.code === "42501")) {
      const v1Res = await supabaseClient
        .from("tree_ornaments")
        .select(TREE_ORNAMENT_COLUMNS_V1)
        .order("created_at", { ascending: true })
        .limit(MAX_RENDERED_TREE_ORNAMENTS);
      data = v1Res.data as typeof data;
      error = v1Res.error;

      if (error && (error.code === "42703" || error.code === "PGRST204")) {
        const legacyRes = await supabaseClient
          .from("tree_ornaments")
          .select(TREE_ORNAMENT_COLUMNS_LEGACY)
          .order("created_at", { ascending: true })
          .limit(MAX_RENDERED_TREE_ORNAMENTS);
        data = legacyRes.data as typeof data;
        error = legacyRes.error;
      }
    }

    if (error || !data) {
      return readFallbackTreeOrnaments();
    }

    const remote = data
      .map((row) => normalizeTreeOrnamentRow(row))
      .filter((item): item is TreeOrnament => item !== null);
    const fallback = readFallbackTreeOrnaments();
    if (fallback.length === 0) return remote;
    const seen = new Set(remote.map((item) => item.id));
    return [...remote, ...fallback.filter((item) => !seen.has(item.id))];
  } catch {
    return readFallbackTreeOrnaments();
  }
}

export async function insertTreeOrnament(input: {
  treeId?: TreeId;
  treeIndex?: TreeIndex;
  x: number;
  y: number;
  type: TreeOrnamentType;
  color: TreeOrnamentColor;
  studentName?: string;
}): Promise<TreeOrnament> {
  const safeTreeId: TreeId =
    input.treeId && TREE_IDS.includes(input.treeId)
      ? input.treeId
      : input.treeIndex !== undefined
        ? treeIndexToId(input.treeIndex)
        : "tree-1";
  const safeTreeIndex = treeIdToIndex(safeTreeId);
  const clamped = clampPointToTreeCanopy(input.x, input.y, safeTreeId);
  const safeType = TREE_ORNAMENT_TYPES.includes(input.type) ? input.type : "ball";
  const safeColor = TREE_ORNAMENT_COLORS.includes(input.color) ? input.color : "#E8B948";
  const safeName = sanitizeStudentName(input.studentName);
  const clientToken = getOrCreateTreeClientToken();

  const { data, error } = await supabaseClient
    .from("tree_ornaments")
    .insert({
      tree_index: safeTreeIndex,
      x: clamped.x,
      y: clamped.y,
      type: safeType,
      color: safeColor,
      student_name: safeName,
      client_token: clientToken,
    })
    .select(TREE_ORNAMENT_COLUMNS_V2)
    .single();

  if (error || !data) {
    if (isMissingTreeTableOrSchemaError(error)) {
      const localOrnament = createLocalOrnament({
        tree_index: safeTreeIndex,
        tree_id: safeTreeId,
        x: clamped.x,
        y: clamped.y,
        type: safeType,
        color: safeColor,
        student_name: safeName,
      });
      writeFallbackTreeOrnament(localOrnament);
      return localOrnament;
    }
    throw new Error(error?.message || "تعذّر إضافة الزينة للشجرة حالياً.");
  }

  const normalized = normalizeTreeOrnamentRow(data);
  if (!normalized) {
    throw new Error("بيانات الزينة غير صالحة.");
  }

  return normalized;
}

export async function deleteOwnTreeOrnament(ornamentId: string): Promise<boolean> {
  const myIds = getDeviceDecoratedIds();
  if (!myIds.includes(ornamentId)) {
    throw new Error("لا يمكنك حذف زينة تخص طالباً آخر.");
  }

  removeFallbackTreeOrnament(ornamentId);

  const clientToken = getOrCreateTreeClientToken();
  const { data, error } = await supabaseClient.rpc("delete_own_ornament", {
    p_id: ornamentId,
    p_token: clientToken,
  });

  if (error) {
    if (isMissingTreeTableOrSchemaError(error)) {
      // Allow clean local undo if the database RPC migration hasn't been executed yet
      return true;
    }
    throw new Error(error.message || "تعذّر حذف الزينة حالياً.");
  }

  // If the row was stored locally (e.g. before migration) or deleted remotely, refund cleanly
  return data === true || data === null;
}

export function subscribeToTreeOrnaments(
  onInsertOrHandlers:
    | ((ornament: TreeOrnament) => void)
    | {
        onInsert: (ornament: TreeOrnament) => void;
        onDelete?: (ornamentId: string) => void;
      },
): () => void {
  if (typeof window === "undefined" || typeof WebSocket === "undefined") {
    return () => {};
  }

  const handlers =
    typeof onInsertOrHandlers === "function"
      ? { onInsert: onInsertOrHandlers }
      : onInsertOrHandlers;

  try {
    const channel = supabaseClient
      .channel(`tree-ornaments-realtime-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "tree_ornaments",
        },
        (payload) => {
          const parsed = normalizeTreeOrnamentRow((payload.new ?? {}) as Partial<TreeOrnamentRow>);
          if (parsed) {
            handlers.onInsert(parsed);
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "tree_ornaments",
        },
        (payload) => {
          const deletedId = (payload.old as { id?: unknown } | undefined)?.id;
          if (typeof deletedId === "string" && deletedId.length > 0) {
            handlers.onDelete?.(deletedId);
          }
        },
      )
      .subscribe();

    return () => {
      void supabaseClient.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}
