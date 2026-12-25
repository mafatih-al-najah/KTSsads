import type { CSSProperties, ReactNode } from "react";

export type SoftDiamondVariant =
  "brand" | "glass" | "secondary" | "frost" | "primary-soft" | "muted" | "custom";

export type SoftDiamondSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

const SLOT_SIZE_CLASSES: Record<SoftDiamondSize, string> = {
  xs: "h-7 w-7",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-14 w-14",
  "2xl": "h-16 w-16",
};

const FRAME_SIZE_CLASSES: Record<SoftDiamondSize, string> = {
  xs: "h-[78%] w-[78%]",
  sm: "h-[78%] w-[78%]",
  md: "h-[76%] w-[76%]",
  lg: "h-[76%] w-[76%]",
  xl: "h-[76%] w-[76%]",
  "2xl": "h-[76%] w-[76%]",
};

const VARIANT_CLASSES: Record<SoftDiamondVariant, string> = {
  brand: "soft-diamond-brand",
  glass: "soft-diamond-glass",
  secondary: "soft-diamond-secondary",
  frost: "soft-diamond-frost",
  "primary-soft": "soft-diamond-primary-soft",
  muted: "soft-diamond-muted",
  custom: "soft-diamond-custom",
};

export interface SoftDiamondBadgeProps {
  children: ReactNode;
  variant?: SoftDiamondVariant;
  size?: SoftDiamondSize;
  className?: string;
  frameClassName?: string;
  iconClassName?: string;
  frameStyle?: CSSProperties;
  "aria-hidden"?: boolean;
}

/**
 * Unified Soft Diamond (rotated rounded squircle) icon container.
 * Outer slot preserves exact axis-aligned layout spacing and touch target;
 * inner rounded-square frame rotates 45deg with frosted glass hairline border;
 * icon stays strictly upright (-45deg) and centered.
 */
export function SoftDiamondBadge({
  children,
  variant = "brand",
  size = "lg",
  className = "",
  frameClassName = "",
  iconClassName = "",
  frameStyle,
  "aria-hidden": ariaHidden,
}: SoftDiamondBadgeProps) {
  return (
    <span
      aria-hidden={ariaHidden}
      className={`soft-diamond-slot relative inline-grid shrink-0 place-items-center ${SLOT_SIZE_CLASSES[size]} ${className}`.trim()}
    >
      <span
        style={frameStyle}
        className={`soft-diamond rotate-45 ${FRAME_SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${frameClassName}`.trim()}
      >
        <span
          className={`soft-diamond-icon -rotate-45 inline-grid place-items-center ${iconClassName}`.trim()}
        >
          {children}
        </span>
      </span>
    </span>
  );
}
