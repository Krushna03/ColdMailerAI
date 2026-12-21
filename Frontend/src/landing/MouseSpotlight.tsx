import { useEffect, useRef } from "react";

export default function MouseSpotlight() {
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    const el = glowRef.current;
    if (!el) return;

    let targetX = -999;
    let targetY = -999;
    let rafId = 0;

    const updatePosition = () => {
      rafId = 0;
      el.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      el.style.opacity = "1";
    };

    const handleMouseMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(updatePosition);
      }
    };

    const handleMouseLeave = () => {
      el.style.opacity = "0";
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-30 h-[560px] w-[560px] rounded-full opacity-0 transition-opacity duration-300 will-change-transform hidden sm:block"
      style={{
        background:
          "radial-gradient(circle, rgba(111, 52, 237, 0.14) 0%, rgba(161, 140, 239, 0.05) 42%, transparent 72%)",
      }}
    />
  );
}
