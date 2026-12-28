"use client";
import { useEffect, useRef } from "react";

// The canvas covers this rectangle of hero-editorial.jpg (1344x756); its classes below are the same numbers in percent.
// hero-plate.jpg is that rectangle without the bottle; it reaches the photo's right edge because the shadow does. The photo stays underneath, so it is what visitors see until
// the turn starts, and all they see without WebGL or with reduced motion.
const PLATE = { x: 600, y: 90, w: 744, h: 610 };
const TURN_SECONDS = 18;

export function HeroBottle() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current, photo = box?.parentElement?.querySelector("img");
    if (!box || !photo || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false, stop = () => {};
    // A canvas that gave up its WebGL context cannot get a new one, so every mount brings its own.
    const canvas = document.createElement("canvas"), plate = new Image();
    canvas.className = "size-full animate-[fade_.3s]"; plate.src = "/art/hero-plate.jpg"; box.append(canvas);
    const lost = () => { stop(); canvas.remove(); };
    canvas.addEventListener("webglcontextlost", lost);
    Promise.all([import("@/lib/photo-turn"), photo.decode(), plate.decode()])
      .then(([{ turnPhoto }]) => { if (!gone) stop = turnPhoto(canvas, photo, plate, PLATE, TURN_SECONDS); })
      .catch(() => canvas.remove());
    return () => { gone = true; canvas.removeEventListener("webglcontextlost", lost); stop(); canvas.remove(); };
  }, []);
  return <div ref={ref} aria-hidden className="absolute left-[44.6429%] top-[11.9048%] h-[80.6878%] w-[55.3571%]" />;
}
