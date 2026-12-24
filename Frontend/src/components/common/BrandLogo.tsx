import { cn } from "../../lib/utils";

interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md";
}

/**
 * ColdMailerAI brand mark — original /white-logo.png silhouette rendered
 * directly (no dark box) at full crisp size using a CSS mask filled with
 * a warm amber-gold → espresso gradient for maximum legibility.
 */
export function BrandLogo({
  className,
  showWordmark = true,
  size = "sm",
}: BrandLogoProps) {
  const iconSize = size === "md" ? "h-9 w-9" : "h-7 w-7";
  const textSize = size === "md" ? "text-lg" : "text-[16px]";

  return (
    <span className={cn("inline-flex items-center gap-1.5 shrink-0", className)}>
      <span
        role="img"
        aria-label="ColdMailerAI logo"
        className={cn(
          "inline-block shrink-0 bg-gradient-to-br from-[#28100A] via-[#8B4A1E] to-[#D97706] dark:from-[#FDE68A] dark:via-[#F59E0B] dark:to-[#D97706]",
          iconSize
        )}
        style={{
          WebkitMaskImage: "url(/white-logo.png)",
          maskImage: "url(/white-logo.png)",
          WebkitMaskSize: "contain",
          maskSize: "contain",
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
          WebkitMaskPosition: "center",
          maskPosition: "center",
        }}
      />

      {showWordmark && (
        <span
          className={cn(
            "font-semibold tracking-tight text-foreground leading-none",
            textSize
          )}
        >
          ColdMailerAI
        </span>
      )}
    </span>
  );
}
