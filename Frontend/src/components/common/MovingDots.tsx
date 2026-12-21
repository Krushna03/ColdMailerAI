"use client";

import { memo, useEffect, useRef } from "react";

interface MovingDotsProps {
  contained?: boolean;
}

function MovingDotsComponent({ contained = false }: MovingDotsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const getSize = () => {
      if (contained && canvas.parentElement) {
        return {
          width: canvas.parentElement.clientWidth || window.innerWidth,
          height: canvas.parentElement.clientHeight || window.innerHeight,
        };
      }
      return { width: window.innerWidth, height: window.innerHeight };
    };

    const initial = getSize();
    canvas.width = initial.width;
    canvas.height = initial.height;

    const particles: Particle[] = [];
    const particleCount = 50;

    class Particle {
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;

      constructor() {
        this.x = Math.random() * (canvas?.width ?? window.innerWidth);
        this.y = Math.random() * (canvas?.height ?? window.innerHeight);
        this.size = Math.random() * 2 + 0.1;
        this.speedX = Math.random() * 1 - 0.5;
        this.speedY = Math.random() * 1 - 0.5;
      }

      update() {
        if (!canvas) return;
        this.x += this.speedX;
        this.y += this.speedY;

        if (this.x > canvas.width) this.x = 0;
        else if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0;
        else if (this.y < 0) this.y = canvas.height;
      }

      draw() {
        if (!ctx) return;
        ctx.fillStyle = "rgba(200, 200, 255, 0.5)";
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function init() {
      for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
      }
    }

    let animationFrameId: number;

    function animate() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < particles.length; i++) {
        particles[i].update();
        particles[i].draw();
      }
      animationFrameId = requestAnimationFrame(animate);
    }

    init();
    animate();

    const handleResize = () => {
      if (!canvas) return;
      const next = getSize();
      canvas.width = next.width;
      canvas.height = next.height;
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [contained]);

  return (
    <canvas
      ref={canvasRef}
      className={`${contained ? "absolute inset-0 h-full w-full" : "fixed inset-0"} pointer-events-none`}
    />
  );
}

export const MovingDots = memo(MovingDotsComponent);
