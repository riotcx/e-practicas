import React from "react";
import { ICON_MAP } from "./iconCatalog";
import { Sparkles } from "lucide-react";

export interface DynamicIconProps {
  icon?: string | null;
  size?: number;
  color?: string;
  className?: string;
  strokeWidth?: number;
  badge?: boolean;
  badgeSize?: "sm" | "md" | "lg";
  glow?: boolean;
  title?: string;
}

// Detección robusta de emojis y símbolos Unicode
const EMOJI_REGEX = /(\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Regional_Indicator})/u;

export function isEmojiString(str?: string | null): boolean {
  if (!str) return false;
  const clean = str.trim();
  if (clean.startsWith("emoji:")) return true;
  return EMOJI_REGEX.test(clean);
}

export function cleanIconName(raw?: string | null): string {
  if (!raw) return "";
  let clean = raw.trim();
  if (clean.startsWith("lucide:")) {
    clean = clean.slice(7);
  } else if (clean.startsWith("emoji:")) {
    clean = clean.slice(6);
  }
  return clean;
}

export const DynamicIcon = React.forwardRef<HTMLSpanElement, DynamicIconProps>(
  (
    {
      icon,
      size = 16,
      color,
      className = "",
      strokeWidth = 2,
      badge = false,
      badgeSize = "md",
      glow = false,
      title,
    },
    ref
  ) => {
    const raw = icon ? icon.trim() : "";
    const clean = cleanIconName(raw);

    // 1. Verificar si coincide con un icono vectorial de Lucide
    const lowerKey = clean.toLowerCase();
    const LucideComponent = ICON_MAP[lowerKey];

    const content = (() => {
      if (LucideComponent) {
        return (
          <LucideComponent
            size={size}
            strokeWidth={strokeWidth}
            color={color}
            className={`shrink-0 transition-transform ${glow ? "drop-shadow-[0_0_8px_currentColor]" : ""}`}
            style={color ? { color } : undefined}
          />
        );
      }

      // 2. Si es un emoji o símbolo gráfico explícito (no palabras alfanuméricas)
      if (isEmojiString(raw) || (clean && !/^[a-zA-Z0-9_-]+$/.test(clean) && clean.length <= 4)) {
        return (
          <span
            className="shrink-0 leading-none select-none inline-flex items-center justify-center"
            style={{
              fontSize: `${Math.round(size * 1.05)}px`,
              lineHeight: 1,
            }}
          >
            {clean || "✨"}
          </span>
        );
      }

      // 3. Fallback elegante
      return (
        <Sparkles
          size={size}
          strokeWidth={strokeWidth}
          color={color}
          className="shrink-0 opacity-70"
          style={color ? { color } : undefined}
        />
      );
    })();

    if (!badge) {
      return (
        <span
          ref={ref}
          title={title}
          className={`inline-flex items-center justify-center shrink-0 ${className}`}
        >
          {content}
        </span>
      );
    }

    const badgeSizes = {
      sm: "w-7 h-7 p-1 rounded-md",
      md: "w-9 h-9 p-1.5 rounded-lg",
      lg: "w-12 h-12 p-2 rounded-xl",
    };

    return (
      <span
        ref={ref}
        title={title}
        className={`inline-flex items-center justify-center shrink-0 border transition-all ${
          badgeSizes[badgeSize]
        } ${className}`}
        style={{
          backgroundColor: color ? `${color}15` : "rgba(255,255,255,0.05)",
          borderColor: color ? `${color}35` : "rgba(255,255,255,0.1)",
          boxShadow: glow && color ? `0 0 16px ${color}25` : undefined,
        }}
      >
        {content}
      </span>
    );
  }
);

DynamicIcon.displayName = "DynamicIcon";
