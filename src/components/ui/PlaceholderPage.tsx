// Página mínima compartida por las rutas que llegarán en fases posteriores.
import { Container } from "./Container";

export function PlaceholderPage({
  title,
  detail,
  description,
}: {
  title: string;
  detail?: string;
  description?: string;
}) {
  return (
    <Container className="py-16">
      <div className="mx-auto max-w-2xl rounded-xl border border-border bg-surface p-8 shadow-card">
        <p className="font-spec text-xs uppercase tracking-[0.18em] text-accent">
          Fase 3
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-text">{title}</h1>
        <p className="mt-2 text-sm text-text-muted">
          Próximamente. Esta página es un marcador de posición para la Fase 3.
        </p>
        {description ? (
          <p className="mt-4 text-sm text-text-muted">{description}</p>
        ) : null}
        {detail ? (
          <p className="mt-4 rounded-lg border border-border bg-surface-2 px-3 py-2 font-spec text-sm text-accent">
            {detail}
          </p>
        ) : null}
      </div>
    </Container>
  );
}
