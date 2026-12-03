"use client";

import { m } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useDSGAvatar } from "@/hooks/useDSGAvatar";

const CANVAS_SIZE = 202;

type Particle = {
  tx: number;
  ty: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  delay: number;
  arrived: boolean;
  size: number;
  alpha: number;
  phaseX: number;
  phaseY: number;
};

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

export default function SignatureReveal({
  src = "/signature.svg",
}: {
  src?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000, has: false });
  const resetRef = useRef<() => void>(() => {});
  const stopRef = useRef<() => void>(() => {});
  const activeRef = useRef(false);
  const [active, setActive] = useState(false);
  const avatar = useDSGAvatar();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_SIZE * dpr;
    canvas.height = CANVAS_SIZE * dpr;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    let particles: Particle[] = [];
    let animationFrame: number | null = null;
    let startTime = 0;
    let lastTime = 0;
    let cancelled = false;

    const stop = () => {
      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
      }
    };

    const render = (now: number) => {
      animationFrame = null;
      if (cancelled || !activeRef.current) return;

      const elapsed = (now - startTime) / 1000;
      const step = Math.min((now - lastTime) / (1000 / 60), 2.5);
      lastTime = now;

      context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      context.fillStyle = "#ffffff";

      for (const particle of particles) {
        const time = elapsed - particle.delay;
        if (time < 0) continue;

        const driftX =
          Math.sin(elapsed * 0.55 + particle.phaseX * 0.2) * 0.16;
        const driftY =
          Math.cos(elapsed * 0.45 + particle.phaseY * 0.2) * 0.16;
        let ax = (particle.tx + driftX - particle.x) * 0.018;
        let ay = (particle.ty + driftY - particle.y) * 0.018;

        if (mouseRef.current.has && !reducedMotion) {
          const dx = particle.x - mouseRef.current.x;
          const dy = particle.y - mouseRef.current.y;
          const distanceSquared = dx * dx + dy * dy;
          const radius = 30;

          if (distanceSquared < radius * radius && distanceSquared > 0.5) {
            const distance = Math.sqrt(distanceSquared);
            const falloff = 1 - distance / radius;
            const force = falloff * falloff * 0.75;
            ax += (dx / distance) * force;
            ay += (dy / distance) * force;
          }
        }

        particle.vx = (particle.vx + ax * step) * Math.pow(0.8, step);
        particle.vy = (particle.vy + ay * step) * Math.pow(0.8, step);
        particle.x += particle.vx * step;
        particle.y += particle.vy * step;

        let alpha = Math.min(1, time / 0.45) * particle.alpha;
        if (!particle.arrived) {
          const dx = particle.tx - particle.x;
          const dy = particle.ty - particle.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 5) {
            particle.arrived = true;
          } else {
            alpha *= 1 - smoothstep(5, 58, distance);
          }
        }

        if (alpha <= 0.01) continue;

        context.globalAlpha = alpha;
        context.fillRect(
          particle.x - particle.size / 2,
          particle.y - particle.size / 2,
          particle.size,
          particle.size
        );
      }

      context.globalAlpha = 1;
      animationFrame = requestAnimationFrame(render);
    };

    const reset = () => {
      if (!particles.length || cancelled) return;

      stop();
      mouseRef.current.has = false;
      startTime = performance.now();
      lastTime = startTime;

      const center = CANVAS_SIZE / 2;
      particles.forEach((particle) => {
        const angle = Math.random() * Math.PI * 2;
        const distance =
          CANVAS_SIZE * (0.7 + Math.random() * 0.65);

        particle.x = center + Math.cos(angle) * distance;
        particle.y = center + Math.sin(angle) * distance;
        particle.vx = 0;
        particle.vy = 0;
        particle.arrived = reducedMotion;
        particle.delay = reducedMotion
          ? 0
          : (particle.tx / CANVAS_SIZE) * 0.38 + Math.random() * 0.2;
      });

      if (activeRef.current) {
        animationFrame = requestAnimationFrame(render);
      }
    };

    resetRef.current = reset;
    stopRef.current = stop;

    const image = new window.Image();
    image.decoding = "async";
    image.onload = () => {
      if (cancelled) return;

      const sourceCanvas = document.createElement("canvas");
      sourceCanvas.width = image.naturalWidth;
      sourceCanvas.height = image.naturalHeight;
      const sourceContext = sourceCanvas.getContext("2d", {
        willReadFrequently: true,
      });
      if (!sourceContext) return;

      sourceContext.drawImage(image, 0, 0);
      const sourcePixels = sourceContext.getImageData(
        0,
        0,
        sourceCanvas.width,
        sourceCanvas.height
      ).data;

      let minX = sourceCanvas.width;
      let minY = sourceCanvas.height;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < sourceCanvas.height; y++) {
        for (let x = 0; x < sourceCanvas.width; x++) {
          const alpha = sourcePixels[(y * sourceCanvas.width + x) * 4 + 3] ?? 0;
          if (alpha <= 12) continue;

          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
      }

      if (minX > maxX || minY > maxY) return;

      const padding = 4;
      const sx = Math.max(0, minX - padding);
      const sy = Math.max(0, minY - padding);
      const sw = Math.min(sourceCanvas.width, maxX + padding) - sx;
      const sh = Math.min(sourceCanvas.height, maxY + padding) - sy;
      const drawWidth = CANVAS_SIZE * 0.98;
      const drawHeight = drawWidth * (sh / sw);
      const offsetX = (CANVAS_SIZE - drawWidth) / 2;
      const offsetY = (CANVAS_SIZE - drawHeight) / 2;
      const sampleScale = 2;
      const sampleCanvas = document.createElement("canvas");
      sampleCanvas.width = Math.max(1, Math.round(drawWidth * sampleScale));
      sampleCanvas.height = Math.max(1, Math.round(drawHeight * sampleScale));

      const sampleContext = sampleCanvas.getContext("2d", {
        willReadFrequently: true,
      });
      if (!sampleContext) return;

      sampleContext.drawImage(
        image,
        sx,
        sy,
        sw,
        sh,
        0,
        0,
        sampleCanvas.width,
        sampleCanvas.height
      );
      const pixels = sampleContext.getImageData(
        0,
        0,
        sampleCanvas.width,
        sampleCanvas.height
      ).data;
      const nextParticles: Particle[] = [];

      for (let y = 0; y < sampleCanvas.height; y += 2) {
        for (let x = 0; x < sampleCanvas.width; x += 2) {
          const alpha = pixels[(y * sampleCanvas.width + x) * 4 + 3] ?? 0;
          if (alpha <= 35) continue;

          nextParticles.push({
            tx: offsetX + x / sampleScale,
            ty: offsetY + y / sampleScale,
            x: CANVAS_SIZE / 2,
            y: CANVAS_SIZE / 2,
            vx: 0,
            vy: 0,
            delay: 0,
            arrived: reducedMotion,
            size: 1.4 + Math.random() * 0.35,
            alpha: alpha / 255,
            phaseX: Math.random() * Math.PI * 2,
            phaseY: Math.random() * Math.PI * 2,
          });
        }
      }

      particles = nextParticles;
      if (activeRef.current) reset();
    };
    image.src = src;

    return () => {
      cancelled = true;
      stop();
      resetRef.current = () => {};
      stopRef.current = () => {};
    };
  }, [src]);

  useEffect(() => {
    activeRef.current = active;

    if (active) {
      resetRef.current();
    } else {
      mouseRef.current.has = false;
      stopRef.current();
    }
  }, [active]);

  const handlePointerMove = (event: PointerEvent<HTMLAnchorElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    mouseRef.current = {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_SIZE,
      has: true,
    };
  };

  return (
    <a
      className="signatureAvatar"
      href="https://signature.cnrad.dev/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open Sky's signature website"
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onPointerMove={handlePointerMove}
    >
      <m.div
        className="signatureAvatarArt"
        animate={{ opacity: active ? 0 : 1, scale: active ? 0.88 : 1 }}
        transition={{ duration: 0.38, ease: "easeInOut" }}
      >
        <Image
          src={avatar}
          width={200}
          height={200}
          draggable={false}
          alt=""
          priority
        />
      </m.div>
      <m.canvas
        ref={canvasRef}
        className="signatureCanvas"
        aria-hidden="true"
        initial={false}
        animate={{ opacity: active ? 1 : 0 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
      />
    </a>
  );
}
