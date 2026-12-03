"use client";

// Atmósfera fija de estudio: resplandores cálidos, notación flotante y grano.
// Todo es decorativo, no captura punteros y se apoya solo en transform/opacity.
import type { CSSProperties, ReactNode } from "react";

type NoteKind =
  | "treble"
  | "bass"
  | "quarter"
  | "eighth"
  | "sixteenth"
  | "half"
  | "beamed";

const NOTE_KINDS: readonly NoteKind[] = [
  "treble",
  "eighth",
  "half",
  "sixteenth",
  "bass",
  "quarter",
];

const viewBox = "0 0 24 24";
const strokeProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function NoteGlyph({ kind }: { kind: NoteKind }) {
  let body: ReactNode;
  switch (kind) {
    case "treble":
      body = (
        <>
          <path
            d="M13.6 4.4c2.3.6 3.8 2.5 3.8 4.8 0 2.5-1.7 4.7-4.2 5.6-2.4.9-3.9 2.5-3.9 4.3 0 2.1 1.7 3.7 3.8 3.7 1.9 0 3.4-1.4 3.4-3.3 0-1.7-1.2-2.9-2.8-2.9-1.4 0-2.4 1-2.4 2.3"
            {...strokeProps}
          />
          <path
            d="M11.9 14.3v5.2c0 1.5-1 2.6-2.4 2.6-1.1 0-1.9-.7-1.9-1.7"
            {...strokeProps}
          />
        </>
      );
      break;
    case "bass":
      body = (
        <>
          <path
            d="M10.2 5.6c3.6 1.1 6 3.9 6 7.4 0 2.7-1.7 4.6-4.1 4.6"
            {...strokeProps}
          />
          <circle cx="8.2" cy="15.6" r="1.15" fill="currentColor" stroke="none" />
          <circle cx="12.6" cy="15.6" r="1.15" fill="currentColor" stroke="none" />
        </>
      );
      break;
    case "quarter":
      body = (
        <>
          <ellipse
            cx="8.4"
            cy="17.2"
            rx="3.6"
            ry="2.7"
            transform="rotate(-22 8.4 17.2)"
            fill="currentColor"
            stroke="none"
          />
          <path d="M11.8 16.2V3.8" {...strokeProps} />
        </>
      );
      break;
    case "eighth":
      body = (
        <>
          <ellipse
            cx="8"
            cy="17.4"
            rx="3.4"
            ry="2.6"
            transform="rotate(-22 8 17.4)"
            fill="currentColor"
            stroke="none"
          />
          <path d="M11.2 16.4V3.8c2.7 1 4.6 3.1 5 5.9" {...strokeProps} />
        </>
      );
      break;
    case "sixteenth":
      body = (
        <>
          <ellipse
            cx="7.6"
            cy="17.6"
            rx="3.2"
            ry="2.5"
            transform="rotate(-22 7.6 17.6)"
            fill="currentColor"
            stroke="none"
          />
          <path d="M10.6 16.6V3.8c2.7 1 4.6 3.1 5 5.9" {...strokeProps} />
          <path d="M10.6 8.6c2.7 1 4.6 3.1 5 5.9" {...strokeProps} />
        </>
      );
      break;
    case "half":
      body = (
        <>
          <ellipse
            cx="8.4"
            cy="17.2"
            rx="3.8"
            ry="2.9"
            transform="rotate(-22 8.4 17.2)"
            {...strokeProps}
          />
          <path d="M12 16.2V3.8" {...strokeProps} />
        </>
      );
      break;
    case "beamed":
      body = (
        <>
          <ellipse
            cx="6.4"
            cy="17.8"
            rx="3"
            ry="2.4"
            transform="rotate(-22 6.4 17.8)"
            fill="currentColor"
            stroke="none"
          />
          <ellipse
            cx="16.2"
            cy="15.4"
            rx="3"
            ry="2.4"
            transform="rotate(-22 16.2 15.4)"
            fill="currentColor"
            stroke="none"
          />
          <path d="M9.4 16.8V5.6l9.6-2.1v10.1" {...strokeProps} />
          <path d="M9.4 8.8l9.6-2.1" {...strokeProps} />
        </>
      );
      break;
  }

  return (
    <svg viewBox={viewBox} width="100%" height="100%" aria-hidden="true" focusable="false">
      {body}
    </svg>
  );
}

// Distribución determinista (semilla áurea): nada de Math.random en render.
// 42 glifos repartidos por todo el viewport; el delay negativo los deja en
// pleno vuelo desde el primer fotograma (nada espera a que termine un ciclo).
const NOTES = Array.from({ length: 42 }, (_, index) => {
  // El +0.137 garantiza que ningún delay sea 0: todos arrancan en pleno vuelo.
  const progress = (0.137 + index * 0.6180339887) % 1;
  const duration = 14 + ((index * 7) % 13);
  return {
    kind: NOTE_KINDS[index % NOTE_KINDS.length] ?? "quarter",
    left: Number((2 + ((index * 37.137) % 96)).toFixed(2)),
    top: Number(((index * 19.719) % 100).toFixed(2)),
    size: 18 + ((index * 11) % 21),
    opacity: Number((0.12 + ((index * 17) % 15) / 100).toFixed(2)),
    duration,
    delay: -(progress * duration),
    drift: ((index * 29) % 91) - 45,
    rotateStart: ((index * 53) % 51) - 25,
    rotateEnd: ((index * 47) % 51) - 25,
    tone: index % 2 === 0 ? "#F59E0B" : "#F3F4F6",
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
          className="studio-note"
          style={
            {
              left: `${note.left}%`,
              top: `${note.top}%`,
              width: note.size,
              height: note.size,
              color: note.tone,
              "--note-opacity": note.opacity,
              "--note-duration": `${note.duration}s`,
              "--note-delay": `${note.delay}s`,
              "--note-drift-x": `${note.drift}px`,
              "--note-rot-a": `${note.rotateStart}deg`,
              "--note-rot-b": `${note.rotateEnd}deg`,
            } as CSSProperties
          }
        >
          <NoteGlyph kind={note.kind} />
        </span>
      ))}

      <div className="studio-grain absolute inset-0 opacity-[0.05]" />
    </div>
  );
}
