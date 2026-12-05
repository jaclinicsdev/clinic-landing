"use client";

import { useEffect, useRef, type RefObject } from "react";
import { createCrossScene, type CrossLayout, type CrossSceneState } from "./crossScene";

interface CrossCanvasProps {
  stateRef: RefObject<CrossSceneState>;
  layout: CrossLayout;
  className?: string;
}

/** Cruz 3D em WebGL. Carregada só no cliente (ver LazyCrossCanvas). */
export default function CrossCanvas({ stateRef, layout, className }: CrossCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 767px)").matches;

    // Um canvas novo a cada montagem: o contexto WebGL de um canvas descartado não volta.
    const canvas = document.createElement("canvas");
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    host.appendChild(canvas);

    let scene: ReturnType<typeof createCrossScene> | null = null;
    try {
      scene = createCrossScene(canvas, stateRef.current, {
        layout,
        particles: mobile ? 1600 : 4200,
        reducedMotion,
      });
    } catch {
      // Sem WebGL: a página segue normal, só sem o 3D.
      canvas.remove();
    }
    return () => {
      scene?.dispose();
      canvas.remove();
    };
  }, [layout, stateRef]);

  return <div ref={hostRef} aria-hidden="true" className={className} />;
}
