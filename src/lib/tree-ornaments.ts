import { z } from "zod";
import { supabaseClient, type TreeOrnamentRow } from "@/lib/supabaseClient";

export const TREE_ORNAMENT_TYPES = ["ball", "bell", "ribbon", "gift"] as const;
export type TreeOrnamentType = (typeof TREE_ORNAMENT_TYPES)[number];

export const TREE_ORNAMENT_COLORS = [
  "#E8B948", // Warm gold
  "#C83E4D", // Cranberry red
  "#F8FAFC", // Pearl silver-white
  "#7DD3FC", // Soft winter ice blue
] as const;
export type TreeOrnamentColor = (typeof TREE_ORNAMENT_COLORS)[number];

export const TREE_DECORATED_STORAGE_KEY = "kts_christmas_tree_decorated_v1";
export const MAX_RENDERED_TREE_ORNAMENTS = 500;

export const treeOrnamentSchema = z.object({
  id: z.string().min(1).max(128),
  x: z.number().finite().min(35).max(185),
  y: z.number().finite().min(34).max(225),
  type: z.enum(TREE_ORNAMENT_TYPES),
  color: z.enum(TREE_ORNAMENT_COLORS),
  created_at: z.string().min(1),
});

export type TreeOrnament = z.infer<typeof treeOrnamentSchema>;

export const TREE_VIEWBOX_WIDTH = 220;
export const TREE_VIEWBOX_HEIGHT = 276;

const CANOPY_TIERS = [
  { topY: 29, bottomY: 83, maxHalf: 24 },
  { topY: 50, bottomY: 117.5, maxHalf: 35 },
  { topY: 74, bottomY: 153.5, maxHalf: 47 },
  { topY: 102, bottomY: 190.5, maxHalf: 59 },
  { topY: 132, bottomY: 229, maxHalf: 70 },
] as const;

export function getTreeCanopyBoundsAtY(y: number): { minX: number; maxX: number } {
  const clampedY = Math.min(218, Math.max(42, y));
  let bestHalf = 6;
  for (const tier of CANOPY_TIERS) {
    if (clampedY >= tier.topY && clampedY <= tier.bottomY) {
      const progress = (clampedY - tier.topY) / (tier.bottomY - tier.topY);
      bestHalf = Math.max(bestHalf, progress * (tier.maxHalf - 5));
    }
  }
  return {
    minX: Number((110 - bestHalf).toFixed(2)),
    maxX: Number((110 + bestHalf).toFixed(2)),
  };
}

export function clampPointToTreeCanopy(x: number, y: number): { x: number; y: number } {
  const clampedY = Number(Math.min(218, Math.max(42, y)).toFixed(2));
  const { minX, maxX } = getTreeCanopyBoundsAtY(clampedY);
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

export function pickOrnamentPointFromIndex(seed: number): { x: number; y: number } {
  const y = 66 + ((seed * 29) % 138);
  const { minX, maxX } = getTreeCanopyBoundsAtY(y);
  const span = Math.max(4, maxX - minX);
  const ratio = ((seed * 47 + 19) % 100) / 100;
  return clampPointToTreeCanopy(minX + span * ratio, y);
}

export function normalizeTreeOrnamentRow(raw: Partial<TreeOrnamentRow>): TreeOrnament | null {
  const parsed = treeOrnamentSchema.safeParse({
    id: raw.id,
    x: typeof raw.x === "number" ? raw.x : Number(raw.x),
    y: typeof raw.y === "number" ? raw.y : Number(raw.y),
    type: raw.type,
    color: raw.color,
    created_at: raw.created_at,
  });
  return parsed.success ? parsed.data : null;
}

export function hasDeviceDecoratedTree(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(window.localStorage.getItem(TREE_DECORATED_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function markDeviceDecoratedTree(ornamentId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      TREE_DECORATED_STORAGE_KEY,
      JSON.stringify({ id: ornamentId, decoratedAt: new Date().toISOString() }),
    );
  } catch {
    /* Storage may be unavailable in private browsing or restricted embeds. */
  }
}

const TREE_ORNAMENT_COLUMNS = "id, x, y, type, color, created_at";

export const TREE_FALLBACK_ORNAMENTS_KEY = "kts_christmas_tree_fallback_ornaments_v1";

function isMissingTreeTableError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === "PGRST205" || error.code === "42P01") return true;
  const msg = (error.message ?? "").toLowerCase();
  return msg.includes("does not exist") || msg.includes("could not find the table");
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

function createLocalOrnament(input: {
  x: number;
  y: number;
  type: TreeOrnamentType;
  color: TreeOrnamentColor;
}): TreeOrnament {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    x: input.x,
    y: input.y,
    type: input.type,
    color: input.color,
    created_at: new Date().toISOString(),
  };
}

export async function fetchTreeOrnaments(): Promise<TreeOrnament[]> {
  try {
    const { data, error } = await supabaseClient
      .from("tree_ornaments")
      .select(TREE_ORNAMENT_COLUMNS)
      .order("created_at", { ascending: true })
      .limit(MAX_RENDERED_TREE_ORNAMENTS);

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
  x: number;
  y: number;
  type: TreeOrnamentType;
  color: TreeOrnamentColor;
}): Promise<TreeOrnament> {
  const clamped = clampPointToTreeCanopy(input.x, input.y);
  const safeType = TREE_ORNAMENT_TYPES.includes(input.type) ? input.type : "ball";
  const safeColor = TREE_ORNAMENT_COLORS.includes(input.color) ? input.color : "#E8B948";

  const { data, error } = await supabaseClient
    .from("tree_ornaments")
    .insert({
      x: clamped.x,
      y: clamped.y,
      type: safeType,
      color: safeColor,
    })
    .select(TREE_ORNAMENT_COLUMNS)
    .single();

  if (error || !data) {
    if (isMissingTreeTableError(error)) {
      const localOrnament = createLocalOrnament({
        x: clamped.x,
        y: clamped.y,
        type: safeType,
        color: safeColor,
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

export function subscribeToTreeOrnaments(onInsert: (ornament: TreeOrnament) => void): () => void {
  if (typeof window === "undefined" || typeof WebSocket === "undefined") {
    return () => {};
  }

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
            onInsert(parsed);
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
