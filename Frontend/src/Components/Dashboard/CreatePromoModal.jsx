import React, { useEffect } from "react";
import { TagIcon, XMarkIcon } from "@heroicons/react/24/outline";
import {
  BOOKING_SERVICES,
  getCatalogPrice,
} from "../../Data/bookingServices.js";

const SERVICE_LABELS = {
  "Head Spa Kodomo - 60min (enfant)": {
    title: "Kodomo",
    detail: "Enfant · 60 min",
  },
  "Head Spa Soin Découverte - 30min": {
    title: "Soin Découverte",
    detail: "Adulte · 30 min",
  },
  "Head Spa Rituel Détente - 60min": {
    title: "Rituel Détente",
    detail: "Adulte · 60 min",
  },
  "Head Spa Rituel Ultime - 90min": {
    title: "Rituel Ultime",
    detail: "Adulte · 90 min",
  },
};

function discountedPrice(catalog, percent) {
  const pct = Number(percent);
  if (catalog == null || !Number.isFinite(pct) || pct <= 0) return catalog;
  return Math.max(0, Math.round(catalog * (1 - Math.min(100, pct) / 100)));
}

function CreatePromoModal({
  isOpen,
  onClose,
  form,
  setForm,
  editing,
  saving,
  onSubmit,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const percent = Number(form.discountValue);
  const previewService = form.services[0] || BOOKING_SERVICES[1];
  const catalog = getCatalogPrice(previewService);
  const previewPrice = discountedPrice(catalog, percent);
  const previewTitle =
    form.title.trim() ||
    (Number.isFinite(percent) && percent > 0
      ? `Offre -${percent} %`
      : "Nouvelle offre");

  const toggleService = (name) => {
    setForm((prev) => ({
      ...prev,
      services: prev.services.includes(name)
        ? prev.services.filter((item) => item !== name)
        : [...prev.services, name],
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2f2826]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-2xl sm:rounded-[2rem]"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-modal-title"
      >
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#f0cfcf] via-[#e8b8be] to-[#c97886] px-5 py-4 sm:px-8 sm:py-6">
          <div
            className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/20"
            aria-hidden
          />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80 sm:text-xs sm:tracking-[0.22em]">
                Offre salon
              </p>
              <h3
                id="promo-modal-title"
                className="mt-1 flex items-center gap-2 text-xl font-black text-white sm:text-3xl"
              >
                <TagIcon className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
                <span className="min-w-0">
                  {editing ? "Modifier la promo" : "Nouvelle promo"}
                </span>
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-snug text-white/85 sm:mt-2 sm:text-sm sm:leading-normal">
                Le pourcentage s’affiche tout de suite sur les cards des soins,
                à la réservation et dans les emails.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-xl bg-white/20 p-2 text-white transition hover:bg-white/30"
              aria-label="Fermer"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className="grid flex-1 gap-0 overflow-y-auto lg:grid-cols-[1.15fr_0.85fr]"
        >
          <div className="space-y-5 p-5 sm:p-7">
            <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
              <label className="block text-sm font-semibold text-[#6e5656]">
                Titre de l’offre
                <input
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-2xl border border-[#6e5656]/10 bg-[#faf6f4] px-4 py-3 text-sm outline-none transition focus:border-[#c97886] focus:bg-white focus:ring-4 focus:ring-[#f0cfcf]/70"
                  placeholder="Offre de Noël"
                />
              </label>
              <label className="block text-sm font-semibold text-[#6e5656]">
                Réduction
                <div className="relative mt-1.5">
                  <input
                    required
                    type="number"
                    min="1"
                    max="100"
                    value={form.discountValue}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        discountValue: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-[#6e5656]/10 bg-[#faf6f4] px-4 py-3 pr-10 text-lg font-bold text-[#c97886] outline-none transition focus:border-[#c97886] focus:bg-white focus:ring-4 focus:ring-[#f0cfcf]/70"
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-[#c97886]">
                    %
                  </span>
                </div>
              </label>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold text-[#6e5656]">
                Soins concernés
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {BOOKING_SERVICES.map((name) => {
                  const selected = form.services.includes(name);
                  const meta = SERVICE_LABELS[name];
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleService(name)}
                      className={`rounded-2xl border px-4 py-3 text-left transition ${
                        selected
                          ? "border-[#c97886] bg-[#f0cfcf]/45 shadow-sm"
                          : "border-[#6e5656]/10 bg-[#faf6f4] hover:border-[#e8a8b2]"
                      }`}
                    >
                      <span className="block font-semibold text-[#6e5656]">
                        {meta?.title || name}
                      </span>
                      <span className="text-xs text-[#6e5656]/60">
                        {meta?.detail}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-[#6e5656]">
                Début
                <input
                  type="date"
                  value={form.startsAt}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, startsAt: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-2xl border border-[#6e5656]/10 bg-[#faf6f4] px-4 py-3 text-sm outline-none transition focus:border-[#c97886] focus:bg-white focus:ring-4 focus:ring-[#f0cfcf]/70"
                />
              </label>
              <label className="block text-sm font-semibold text-[#6e5656]">
                Fin
                <input
                  type="date"
                  value={form.endsAt}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, endsAt: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-2xl border border-[#6e5656]/10 bg-[#faf6f4] px-4 py-3 text-sm outline-none transition focus:border-[#c97886] focus:bg-white focus:ring-4 focus:ring-[#f0cfcf]/70"
                />
              </label>
            </div>

            <div className="space-y-3 rounded-2xl bg-[#faf6f4] p-4">
              <label className="flex items-center justify-between gap-3 text-sm font-medium text-[#6e5656]">
                Appliquer aussi aux cartes cadeaux
                <input
                  type="checkbox"
                  checked={form.applyToGiftCards}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      applyToGiftCards: e.target.checked,
                    }))
                  }
                  className="h-5 w-5 accent-[#c97886]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm font-medium text-[#6e5656]">
                Publier tout de suite
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, active: e.target.checked }))
                  }
                  className="h-5 w-5 accent-[#c97886]"
                />
              </label>
            </div>
          </div>

          <aside className="border-t border-[#f0cfcf]/70 bg-[#fdf8f6] p-5 sm:p-7 lg:border-l lg:border-t-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c97886]">
              Aperçu sur le site
            </p>
            <div className="mt-4 overflow-hidden rounded-[1.6rem] border border-[#f0cfcf] bg-white shadow-[0_18px_40px_-24px_rgba(110,86,86,0.45)]">
              <div className="bg-gradient-to-br from-[#fdf6f5] via-[#f8e4e6] to-[#f0cfcf] px-5 pb-6 pt-7 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c97886]">
                  Head Spa
                </p>
                <p className="mt-2 font-display text-2xl font-semibold text-[#6e5656]">
                  {SERVICE_LABELS[previewService]?.title || "Soin"}
                </p>
                {Number.isFinite(percent) && percent > 0 && (
                  <span className="mt-4 inline-flex rounded-full bg-[#c97886] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    -{percent} %
                  </span>
                )}
                <p className="mt-2 font-display text-4xl font-semibold text-[#c97886]">
                  {previewPrice != null ? `${previewPrice} €` : "—"}
                </p>
                {catalog != null && previewPrice < catalog && (
                  <p className="text-sm text-[#6e5656]/45 line-through">
                    {catalog} €
                  </p>
                )}
                <p className="mt-2 text-xs font-medium text-[#c97886]">
                  {previewTitle}
                </p>
              </div>
              <div className="px-5 py-4 text-sm text-[#6e5656]/70">
                {form.services.length} soin
                {form.services.length > 1 ? "s" : ""} concerné
                {form.services.length > 1 ? "s" : ""}
                {form.applyToGiftCards ? " · cartes cadeaux" : ""}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="submit"
                disabled={saving || form.services.length === 0}
                className="rounded-2xl bg-[#6e5656] px-5 py-3.5 font-semibold text-white transition hover:bg-[#c97886] disabled:opacity-60"
              >
                {saving
                  ? "Enregistrement…"
                  : editing
                    ? "Enregistrer"
                    : "Publier la promo"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-[#6e5656]/15 px-5 py-3 font-semibold text-[#6e5656]"
              >
                Annuler
              </button>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}

export default CreatePromoModal;
