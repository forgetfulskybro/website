import { useEffect, useRef } from "react";

export const useShootingStars = () => {
  const starContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = starContainerRef.current;
    if (!container) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return () => {};
    }

    const timeoutIds = new Set<ReturnType<typeof setTimeout>>();
    const schedule = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        timeoutIds.delete(id);
        fn();
      }, ms);
      timeoutIds.add(id);
      return id;
    };

    const planet1 = document.createElement("div");
    planet1.className = "planet planet1";
    container.appendChild(planet1);

    const planet2 = document.createElement("div");
    planet2.className = "planet planet2";
    container.appendChild(planet2);

    const moon = document.createElement("div");
    moon.className = "moon";
    container.appendChild(moon);

    // Pick the same planet for the whole local day so the moon moves
    // between the blue and orange planets from one day to the next.
    const getDailyPlanet = () => {
      const now = new Date();
      const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
      let hash = 0;
      for (let i = 0; i < dayKey.length; i++) {
        hash = (hash * 31 + dayKey.charCodeAt(i)) >>> 0;
      }
      return hash % 2 === 0 ? planet1 : planet2;
    };

    const orbitPlanet = getDailyPlanet();
    const compact = window.innerWidth <= 600;
    const orbitOffsetX = compact
      ? 18 + Math.random() * 8
      : 26 + Math.random() * 14;
    const orbitSquash = 0.38 + Math.random() * 0.1;
    const speed = 0.0032 + Math.random() * 0.0014;
    let angle = Math.random() * 2 * Math.PI;
    let orbit = { cx: 0, cy: 0, rx: 60, ry: 26, moonSize: 45 };

    const measureOrbit = () => {
      const rect = orbitPlanet.getBoundingClientRect();
      const planetRadius = rect.width / 2;
      const rx = planetRadius + orbitOffsetX;
      orbit = {
        cx: rect.left + planetRadius,
        cy: rect.top + rect.height / 2,
        rx,
        ry: rx * orbitSquash,
        moonSize: moon.offsetWidth || (compact ? 24 : 34),
      };
    };
    measureOrbit();

    const planetZIndex =
      parseInt(window.getComputedStyle(orbitPlanet).zIndex, 10) || 0;

    let moonRaf = 0;
    const animateMoon = () => {
      angle += speed;
      const depth = Math.sin(angle);
      const x = orbit.cx + orbit.rx * Math.cos(angle) - orbit.moonSize / 2;
      const y = orbit.cy + orbit.ry * depth - orbit.moonSize / 2;
      moon.style.cssText = `left:${x}px;top:${y}px`;
      // Far half of the orbit (depth < 0) goes behind the planet.
      moon.style.zIndex = String(
        depth < 0 ? planetZIndex - 1 : planetZIndex + 1
      );
      const scale = 0.88 + 0.12 * ((depth + 1) / 2);
      moon.style.transform = `scale(${scale})`;
      moonRaf = requestAnimationFrame(animateMoon);
    };
    moonRaf = requestAnimationFrame(animateMoon);

    window.addEventListener("resize", measureOrbit);

    const createStar = () => {
      const star = document.createElement("div");
      star.className = "shootingStar";
      const top = -5 - Math.random() * 5;
      const left = Math.random() * 100;
      const duration = 2000 + Math.random() * 1000;
      star.style.cssText = `top:${top}vh;left:${left}vw;transform:rotate(135deg);animation-duration:${duration}ms;animation-delay:0ms`;
      container.appendChild(star);

      schedule(() => star.remove(), duration);
    };

    const createComet = () => {
      const comet = document.createElement("div");
      comet.className = "comet";
      const top = -10 - Math.random() * 20;
      const left = Math.random() * 100;
      const right = Math.random() * -100;
      const width = 300 + Math.random() * 200;
      const duration = 5000 + Math.random() * 3000;
      comet.style.cssText = `right:${right}vw;top:${top}vh;left:${left}vw;transform:rotate(200deg);width:${width}px;animation-duration:${duration}ms;animation-delay:0ms`;
      container.appendChild(comet);

      schedule(() => comet.remove(), duration);
    };

    const spawnStars = () => {
      const starCount = Math.floor(Math.random() * 4);
      for (let i = 0; i < starCount; i++) {
        createStar();
      }
      const nextSpawnDelay = 1000 + Math.random() * 4000;
      schedule(spawnStars, nextSpawnDelay);
    };

    const spawnComet = () => {
      if (Math.random() < 0.2) {
        createComet();
      }
      const nextCometDelay = 5000 + Math.random() * 10000;
      schedule(spawnComet, nextCometDelay);
    };

    spawnStars();
    spawnComet();

    return () => {
      cancelAnimationFrame(moonRaf);
      window.removeEventListener("resize", measureOrbit);
      timeoutIds.forEach(clearTimeout);
      timeoutIds.clear();
      container.innerHTML = "";
    };
  }, []);

  return starContainerRef;
};
