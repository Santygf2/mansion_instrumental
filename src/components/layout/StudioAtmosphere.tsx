"use client";

// Atmósfera fija de estudio: resplandores cálidos, notación flotante y grano.
// Las notas usan glifos tipográficos nítidos (no SVG dibujado a mano) para que
// nunca deformen ni crezcan; todo es decorativo y no captura punteros.
import type { CSSProperties } from "react";

// Glifos de notación musical: claves, figuras y corcheas.
const NOTE_GLYPHS = ["𝄞", "𝄢", "♩", "♪", "♫", "♬", "𝅗𝅥"] as const;

// Distribución determinista (semilla áurea): nada de Math.random en render.
// 48 partículas repartidas por todo el viewport; el delay negativo las deja en
// pleno vuelo desde el primer fotograma (nada espera a terminar un ciclo).
const NOTES = Array.from({ length: 48 }, (_, index) => {
  const progress = (0.137 + index * 0.6180339887) % 1;
  const duration = 12 + ((index * 5) % 11); // 12–22 s
  return {
    glyph: NOTE_GLYPHS[index % NOTE_GLYPHS.length] ?? "♪",
    left: Number((2 + ((index * 37.137) % 94)).toFixed(2)),
    top: Number(((index * 19.719) % 100).toFixed(2)),
    size: 18 + ((index * 7) % 17), // 18–34 px
    opacity: Number((0.16 + ((index * 13) % 15) / 100).toFixed(2)), // 0.16–0.30
    duration,
    delay: Number((-(progress * duration)).toFixed(2)),
    drift: ((index * 29) % 91) - 45, // ±45 px
    rotate: ((index * 53) % 41) - 20, // −20° a +20°
    tone: index % 2 === 0 ? "#F3F4F6" : "#F59E0B",
  };
});

export function StudioAtmosphere() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="studio-aura studio-aura-warm absolute -left-[15%] top-[4%] h-[62vmax] w-[62vmax] rounded-full bg-[radial-gradient(circle,#F59E0B_0%,rgba(245,158,11,0)_68%)] blur-[140px]" />
      <div className="studio-aura studio-aura-cool absolute -right-[18%] bottom-[-10%] h-[66vmax] w-[66vmax] rounded-full bg-[radial-gradient(circle,#2563EB_0%,rgba(37,99,235,0)_68%)] blur-[140px]" />
      <div className="studio-grid absolute inset-0" />

      {NOTES.map((note, index) => (
        <span
          key={index}
          className="studio-note font-serif"
          style={
            {
              left: `${note.left}%`,
              top: `${note.top}%`,
              fontSize: `${note.size}px`,
              lineHeight: 1,
              userSelect: "none",
              color: note.tone,
              "--note-opacity": note.opacity,
              "--note-duration": `${note.duration}s`,
              "--note-delay": `${note.delay}s`,
              "--drift-x": `${note.drift}px`,
              "--rot": `${note.rotate}deg`,
            } as CSSProperties
          }
        >
          {note.glyph}
        </span>
      ))}

      <div className="studio-grain absolute inset-0 opacity-[0.05]" />
    </div>
  );
}
