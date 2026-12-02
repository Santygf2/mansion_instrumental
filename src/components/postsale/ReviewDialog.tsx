"use client";

// Formulario de reseña verificada con estrellas, autocompletado y validación.
import clsx from "clsx";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { CheckIcon, StarIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/ToastProvider";
import { useStore } from "@/store/useStore";
import type { ItemTarget } from "./postsale-ui";

export interface ReviewDialogProps {
  target: ItemTarget | null;
  email: string;
  onClose: () => void;
}

type Rating = 0 | 1 | 2 | 3 | 4 | 5;

interface ReviewErrors {
  rating?: string;
  buyerName?: string;
  comment?: string;
  form?: string;
}

const RATINGS: Rating[] = [1, 2, 3, 4, 5];

export function ReviewDialog({ target, email, onClose }: ReviewDialogProps) {
  const productName = target?.item.name ?? "este producto";

  return (
    <Dialog
      open={target !== null}
      onClose={onClose}
      label={`Escribir reseña de ${productName}`}
      className="w-[min(94vw,40rem)]"
      closeLabel="Cerrar formulario de reseña"
    >
      {target ? (
        <ReviewForm
          key={`${target.order.id}:${target.item.productId}:${target.item.variantId}`}
          target={target}
          email={email}
          onClose={onClose}
        />
      ) : null}
    </Dialog>
  );
}

function ReviewForm({
  target,
  email,
  onClose,
}: {
  target: ItemTarget;
  email: string;
  onClose: () => void;
}) {
  const { actions } = useStore();
  const { showToast } = useToast();
  const [rating, setRating] = useState<Rating>(0);
  const [hoverRating, setHoverRating] = useState<Rating>(0);
  const [buyerName, setBuyerName] = useState(target.order.customer.fullName);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<ReviewErrors>({});

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, value: Rating) {
    let next: Rating | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      next = Math.min(5, value + 1) as Rating;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      next = Math.max(1, value - 1) as Rating;
    } else if (event.key === "Home") {
      next = 1;
    } else if (event.key === "End") {
      next = 5;
    }
    if (next === null) return;
    event.preventDefault();
    setRating(next);
    setErrors((previous) => ({ ...previous, rating: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: ReviewErrors = {};
    if (rating === 0) nextErrors.rating = "Selecciona de 1 a 5 estrellas.";
    if (buyerName.trim().length < 3) {
      nextErrors.buyerName = "Escribe el nombre con el que firmarás la reseña.";
    }
    if (comment.trim().length < 10) {
      nextErrors.comment = "El comentario debe tener al menos 10 caracteres.";
    }
    setErrors(nextErrors);
    if (rating === 0 || Object.keys(nextErrors).length > 0) return;

    const result = actions.addReview({
      productId: target.item.productId,
      orderId: target.order.id,
      rating,
      comment: comment.trim(),
      buyerName: buyerName.trim(),
    });
    if (!result.ok) {
      setErrors({ form: result.error });
      showToast(result.error, "danger");
      return;
    }
    showToast("Tu reseña verificada se publicó correctamente.", "success");
    onClose();
  }

  const displayRating = hoverRating > 0 ? hoverRating : rating;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-h-[90dvh] overflow-y-auto p-5 sm:p-6"
    >
      <p className="font-spec text-[11px] uppercase tracking-[0.18em] text-accent">
        Reseña verificada
      </p>
      <h2 className="mt-1 text-lg font-semibold text-text">{target.item.name}</h2>
      <p className="mt-0.5 text-xs text-text-muted">
        Pedido <span className="font-spec">{target.order.reference}</span> ·{" "}
        {target.item.variantLabel}
      </p>

      {errors.form ? (
        <p
          role="alert"
          className="mt-4 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {errors.form}
        </p>
      ) : null}

      <fieldset className="mt-5">
        <legend className="text-sm font-medium text-text">Calificación</legend>
        <div
          role="radiogroup"
          aria-label="Calificación de 1 a 5 estrellas"
          className="mt-1.5 flex items-center gap-1"
          onMouseLeave={() => setHoverRating(0)}
        >
          {RATINGS.map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
              tabIndex={rating === value || (rating === 0 && value === 1) ? 0 : -1}
              onClick={() => {
                setRating(value);
                setErrors((previous) => ({ ...previous, rating: undefined }));
              }}
              onMouseEnter={() => setHoverRating(value)}
              onFocus={() => setHoverRating(value)}
              onBlur={() => setHoverRating(0)}
              onKeyDown={(event) => handleKeyDown(event, value)}
              className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md transition-colors duration-fast hover:bg-surface-2"
            >
              <StarIcon
                size={27}
                filled={value <= displayRating}
                className={clsx(
                  "transition-colors duration-fast",
                  value <= displayRating ? "text-accent" : "text-text-muted",
                )}
              />
            </button>
          ))}
          <span className="ml-2 text-sm text-text-muted" aria-live="polite">
            {rating > 0 ? `${rating} de 5` : "Selecciona una calificación"}
          </span>
        </div>
        {errors.rating ? (
          <p role="alert" className="mt-1 text-xs font-medium text-danger">
            {errors.rating}
          </p>
        ) : null}
      </fieldset>

      <div className="mt-5">
        <label htmlFor="review-buyer-name" className="text-sm font-medium text-text">
          Nombre y apellido
        </label>
        <input
          id="review-buyer-name"
          type="text"
          autoComplete="name"
          value={buyerName}
          onChange={(event) => {
            setBuyerName(event.target.value);
            setErrors((previous) => ({ ...previous, buyerName: undefined }));
          }}
          aria-invalid={errors.buyerName ? true : undefined}
          aria-describedby="review-buyer-name-help"
          className={clsx(
            "mt-1.5 min-h-11 w-full rounded-md border bg-bg px-3 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
            errors.buyerName ? "border-danger" : "border-border",
          )}
        />
        <div id="review-buyer-name-help" className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setBuyerName(target.order.customer.fullName);
              setErrors((previous) => ({ ...previous, buyerName: undefined }));
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-muted transition-colors duration-fast hover:border-border-strong hover:text-text"
          >
            <span
              aria-hidden="true"
              className="grid size-4 place-items-center rounded-full bg-white text-[9px] font-bold text-[#4285f4]"
            >
              G
            </span>
            Cuenta Google vinculada al correo
          </button>
          <span className="text-[11px] text-text-muted">Autocompletado con {email}</span>
        </div>
        {errors.buyerName ? (
          <p role="alert" className="mt-1 text-xs font-medium text-danger">
            {errors.buyerName}
          </p>
        ) : null}
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="review-comment" className="text-sm font-medium text-text">
            Comentario
          </label>
          <span className="font-spec text-[11px] text-text-muted">
            {comment.trim().length} / 10 mín.
          </span>
        </div>
        <textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(event) => {
            setComment(event.target.value);
            setErrors((previous) => ({ ...previous, comment: undefined }));
          }}
          aria-invalid={errors.comment ? true : undefined}
          aria-describedby="review-comment-help"
          placeholder="Cuéntanos cómo suena, cómo llegó y qué te pareció la compra."
          className={clsx(
            "mt-1.5 w-full resize-y rounded-md border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-muted/60 transition-colors duration-fast focus:border-accent",
            errors.comment ? "border-danger" : "border-border",
          )}
        />
        <p id="review-comment-help" className="mt-1 text-xs text-text-muted">
          Mínimo 10 caracteres. Tu reseña quedará marcada como verificada.
        </p>
        {errors.comment ? (
          <p role="alert" className="mt-1 text-xs font-medium text-danger">
            {errors.comment}
          </p>
        ) : null}
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit">
          <CheckIcon size={16} />
          Publicar reseña
        </Button>
      </div>
    </form>
  );
}
