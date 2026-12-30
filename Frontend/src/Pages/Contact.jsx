import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { GiftIcon, PhoneIcon } from "@heroicons/react/24/outline";
import { addAppointment } from "../utils/appointments";
import API_BASE_URL from "../config/api.config.js";
import {
  BOOKING_SERVICES,
  getCatalogPrice,
} from "../Data/bookingServices.js";
import {
  getPromoForService,
  useActivePromotions,
} from "../hooks/useActivePromotions.js";
import PromoPrice from "../Components/UI/PromoPrice";

const STEPS = [
  { id: 1, label: "Soin" },
  { id: 2, label: "Date" },
  { id: 3, label: "Coordonnées" },
];
const DATES_PAGE = 14;

function formatDayChip(dateStr) {
  const d = new Date(`${dateStr}T12:00:00`);
  return {
    weekday: d.toLocaleDateString("fr-FR", { weekday: "short" }),
    day: d.toLocaleDateString("fr-FR", { day: "numeric" }),
    month: d.toLocaleDateString("fr-FR", { month: "short" }),
  };
}

function formatHour(value) {
  const [h, m] = value.split(":");
  return m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
}

function formatLongDate(dateStr) {
  return new Date(`${dateStr}T12:00:00`).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function Contact() {
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(1);
  const [service, setService] = useState("");
  const [date, setDate] = useState("");
  const [heure, setHeure] = useState("");
  const [calendar, setCalendar] = useState([]);
  const [visibleDateCount, setVisibleDateCount] = useState(DATES_PAGE);
  const [loadingDates, setLoadingDates] = useState(false);
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    email: "",
    telephone: "",
    message: "",
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetIn, setResetIn] = useState(30);
  const promoMap = useActivePromotions();

  const resetBookingForm = () => {
    setIsSubmitted(false);
    setStep(1);
    setService("");
    setDate("");
    setHeure("");
    setVisibleDateCount(DATES_PAGE);
    setFormData({
      nom: "",
      prenom: "",
      email: "",
      telephone: "",
      message: "",
    });
    setError("");
    setResetIn(30);
  };

  useEffect(() => {
    if (!isSubmitted) return undefined;
    setResetIn(30);
    const startedAt = Date.now();
    const interval = setInterval(() => {
      const left = Math.max(0, 30 - Math.floor((Date.now() - startedAt) / 1000));
      setResetIn(left);
    }, 250);
    const timeout = setTimeout(() => {
      resetBookingForm();
    }, 30000);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSubmitted]);

  useEffect(() => {
    const serviceParam = searchParams.get("service");
    if (serviceParam && BOOKING_SERVICES.includes(serviceParam)) {
      setService(serviceParam);
      setStep(2);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!service) {
      setCalendar([]);
      setVisibleDateCount(DATES_PAGE);
      return;
    }
    let cancelled = false;
    setLoadingDates(true);
    setVisibleDateCount(DATES_PAGE);
    fetch(
      `${API_BASE_URL}/availability/calendar?service=${encodeURIComponent(service)}`,
    )
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const dates = data.success ? data.data?.dates || [] : [];
        setCalendar(dates);
        const first = dates[0];
        if (!first) {
          setDate("");
          setHeure("");
          return;
        }
        setDate((current) =>
          current && dates.some((d) => d.date === current)
            ? current
            : first.date,
        );
        setHeure("");
      })
      .catch(() => {
        if (!cancelled) setCalendar([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDates(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service]);

  const slotsForDate = useMemo(() => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const found = calendar.find((d) => d.date === date);
    let slots = found?.slots || [];
    if (date === todayStr) {
      const nowMinutes = today.getHours() * 60 + today.getMinutes();
      slots = slots.filter((time) => {
        const [h, m] = time.split(":").map(Number);
        return h * 60 + m > nowMinutes;
      });
    }
    return slots;
  }, [calendar, date]);

  const nextSlot = useMemo(() => {
    const firstDay = calendar[0];
    if (!firstDay?.slots?.length) return null;
    return { date: firstDay.date, heure: firstDay.slots[0] };
  }, [calendar]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const goNext = () => {
    setError("");
    if (step === 1 && !service) {
      setError("Choisissez un soin pour continuer.");
      return;
    }
    if (step === 2 && (!date || !heure)) {
      setError("Choisissez une date et une heure.");
      return;
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const fresh = await fetch(
        `${API_BASE_URL}/availability/calendar?service=${encodeURIComponent(service)}`,
      ).then((r) => r.json());
      const day = (fresh.data?.dates || []).find((d) => d.date === date);
      if (!day || !day.slots.includes(heure)) {
        setError("Ce créneau n’est plus disponible. Choisissez-en un autre.");
        setStep(2);
        setCalendar(fresh.data?.dates || []);
        setHeure("");
        return;
      }

      await addAppointment({
        ...formData,
        service,
        date,
        heure,
        carteCadeaux: false,
      });
      setIsSubmitted(true);
    } catch (err) {
      setError(
        err.message ||
          "La réservation n’a pas pu être envoyée. Vous pouvez aussi appeler Laura.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const fieldClass =
    "w-full rounded-2xl border border-[#6e5656]/12 bg-[#faf6f4] px-4 py-3.5 font-body text-base text-[#2f2826] outline-none transition focus:border-[#c97886] focus:bg-white focus:ring-4 focus:ring-[#f0cfcf]/60";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#faf6f4] px-4 pb-20 pt-28 sm:px-6">
      <div className="relative mx-auto max-w-3xl">
        <header className="mb-8 text-center">
          <h1 className="font-display text-4xl font-medium text-[#6e5656] sm:text-5xl">
            Réserver un{" "}
            <span className="font-alex-brush text-[#c97886]">soin</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl font-body text-base text-[#6e5656]/70">
            Choisissez votre soin, puis le prochain créneau disponible.
          </p>
        </header>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/carte-cadeau"
            className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#c97886]/40 bg-white px-5 py-3 font-body text-base font-semibold text-[#6e5656]"
          >
            <GiftIcon className="h-5 w-5 text-[#c97886]" />
            Offrir une carte cadeau
          </Link>
          <a
            href="tel:0787984341"
            className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-[#6e5656] px-5 py-3 font-body text-base font-semibold text-white"
          >
            <PhoneIcon className="h-5 w-5" />
            Appeler Laura
          </a>
        </div>

        {isSubmitted ? (
          <div className="rounded-[2rem] bg-white p-8 text-center shadow-lg sm:p-12">
            <h2 className="font-display text-3xl text-[#6e5656]">
              Réservation enregistrée
            </h2>
            <p className="mx-auto mt-3 max-w-md font-body text-base text-[#6e5656]/70">
              Un email de confirmation va vous être envoyé. À très bientôt.
            </p>
            <button
              type="button"
              onClick={resetBookingForm}
              className="mt-8 inline-flex min-h-[52px] items-center rounded-full bg-[#6e5656] px-8 py-3 font-body text-base font-semibold text-white"
            >
              Retour
            </button>
            <p className="mt-4 font-body text-sm text-[#6e5656]/55">
              Le formulaire revient dans {resetIn} seconde
              {resetIn > 1 ? "s" : ""}.
            </p>
          </div>
        ) : (
          <div className="rounded-[2rem] bg-white p-4 shadow-lg sm:p-8">
            <ol className="mb-8 flex w-full items-start">
              {STEPS.map((item, index) => {
                const active = step === item.id;
                const done = step > item.id;
                return (
                  <li
                    key={item.id}
                    className="flex min-w-0 flex-1 flex-col items-center"
                  >
                    <div className="flex w-full items-center">
                      <span
                        className={`h-px flex-1 ${
                          index === 0
                            ? "bg-transparent"
                            : done || active
                              ? "bg-[#c97886]"
                              : "bg-[#6e5656]/15"
                        }`}
                        aria-hidden
                      />
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-body text-sm font-semibold ${
                          active
                            ? "bg-[#6e5656] text-white"
                            : done
                              ? "bg-[#f0cfcf] text-[#6e5656]"
                              : "bg-[#faf6f4] text-[#6e5656]/45"
                        }`}
                      >
                        {item.id}
                      </span>
                      <span
                        className={`h-px flex-1 ${
                          index === STEPS.length - 1
                            ? "bg-transparent"
                            : done
                              ? "bg-[#c97886]"
                              : "bg-[#6e5656]/15"
                        }`}
                        aria-hidden
                      />
                    </div>
                    <span
                      className={`mt-2 w-full px-0.5 text-center font-body text-[11px] font-semibold leading-tight sm:text-sm ${
                        active
                          ? "text-[#6e5656]"
                          : done
                            ? "text-[#6e5656]/80"
                            : "text-[#6e5656]/40"
                      }`}
                    >
                      {item.label}
                    </span>
                  </li>
                );
              })}
            </ol>

            {step === 1 && (
              <div className="space-y-3">
                {BOOKING_SERVICES.map((name) => {
                  const catalog = getCatalogPrice(name);
                  const promo = getPromoForService(promoMap, name);
                  const selected = service === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        setService(name);
                        setDate("");
                        setHeure("");
                      }}
                      className={`flex min-h-[72px] w-full items-center justify-between rounded-2xl border-2 px-5 py-4 text-left ${
                        selected
                          ? "border-[#c97886] bg-[#f0cfcf]/35"
                          : "border-[#6e5656]/10 hover:border-[#e8a8b2]"
                      }`}
                    >
                      <span className="min-w-0 flex-1 break-words pr-3 font-body text-sm font-medium text-[#6e5656] sm:text-lg">
                        {name}
                      </span>
                      {catalog != null && (
                        <PromoPrice
                          catalog={catalog}
                          price={promo?.price}
                          badge={promo?.badge}
                          size="sm"
                          align="end"
                          className="shrink-0"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {step === 2 && (
              <div>
                {loadingDates ? (
                  <p className="py-8 text-center text-[#6e5656]/60">
                    Recherche du prochain créneau…
                  </p>
                ) : calendar.length === 0 ? (
                  <div className="rounded-2xl bg-[#faf6f4] px-5 py-8 text-center">
                    <p className="font-body text-lg font-medium text-[#6e5656]">
                      Aucun créneau libre pour le moment.
                    </p>
                    <p className="mt-2 font-body text-base text-[#6e5656]/65">
                      Vous pouvez appeler Laura pour convenir d’un rendez-vous.
                    </p>
                    <a
                      href="tel:0787984341"
                      className="mt-5 inline-flex min-h-[48px] items-center rounded-full bg-[#6e5656] px-6 py-3 font-body text-sm font-semibold text-white"
                    >
                      07 87 98 43 41
                    </a>
                  </div>
                ) : (
                  <>
                    {nextSlot && (
                      <div className="mb-6 rounded-2xl bg-[#f0cfcf]/45 px-5 py-4">
                        <p className="font-body text-sm font-semibold uppercase tracking-wide text-[#c97886]">
                          Prochain créneau disponible
                        </p>
                        <p className="mt-1 font-body text-lg font-semibold capitalize text-[#6e5656]">
                          {formatLongDate(nextSlot.date)} à{" "}
                          {formatHour(nextSlot.heure)}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setDate(nextSlot.date);
                            setHeure(nextSlot.heure);
                          }}
                          className="mt-3 inline-flex min-h-[48px] items-center rounded-full bg-[#6e5656] px-5 py-2.5 font-body text-sm font-semibold text-white"
                        >
                          Choisir ce créneau
                        </button>
                      </div>
                    )}
                    <p className="mb-3 font-body text-sm font-semibold uppercase tracking-wide text-[#c97886]">
                      Dates disponibles
                    </p>
                    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
                      {calendar.slice(0, visibleDateCount).map((item) => {
                        const chip = formatDayChip(item.date);
                        const selected = date === item.date;
                        return (
                          <button
                            key={item.date}
                            type="button"
                            onClick={() => {
                              setDate(item.date);
                              setHeure("");
                            }}
                            className={`min-w-[76px] rounded-2xl px-3 py-3 text-center ${
                              selected
                                ? "bg-[#6e5656] text-white"
                                : "bg-[#faf6f4] text-[#6e5656]"
                            }`}
                          >
                            <span className="block text-xs uppercase">
                              {chip.weekday}
                            </span>
                            <span className="block text-xl font-semibold">
                              {chip.day}
                            </span>
                            <span className="block text-xs">{chip.month}</span>
                          </button>
                        );
                      })}
                    </div>
                    {calendar.length > visibleDateCount && (
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleDateCount((count) =>
                            Math.min(calendar.length, count + DATES_PAGE),
                          )
                        }
                        className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center rounded-full border border-[#6e5656]/15 bg-white px-5 py-2.5 font-body text-sm font-semibold text-[#6e5656]"
                      >
                        Voir plus loin
                      </button>
                    )}

                    {date && (
                      <div className="mt-6">
                        <p className="mb-3 font-body text-sm font-semibold uppercase tracking-wide text-[#c97886]">
                          Horaires
                        </p>
                        {slotsForDate.length === 0 ? (
                          <p className="text-[#6e5656]/65">
                            Plus de créneau libre ce jour-là.
                          </p>
                        ) : (
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {slotsForDate.map((slot) => (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => setHeure(slot)}
                                className={`min-h-[48px] rounded-xl font-body text-base font-semibold ${
                                  heure === slot
                                    ? "bg-[#c97886] text-white"
                                    : "bg-[#faf6f4] text-[#6e5656]"
                                }`}
                              >
                                {formatHour(slot)}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {step === 3 && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="rounded-2xl bg-[#faf6f4] px-4 py-3 font-body text-sm text-[#6e5656]">
                  {service} ·{" "}
                  {formatLongDate(date)}{" "}
                  · {formatHour(heure)}
                  {(() => {
                    const catalog = getCatalogPrice(service);
                    const promo = getPromoForService(promoMap, service);
                    if (catalog == null) return null;
                    return (
                      <span className="mt-2 block font-semibold text-[#c97886]">
                        {promo
                          ? `${promo.price} € au lieu de ${catalog} € (${promo.badge})`
                          : `${catalog} €`}
                      </span>
                    );
                  })()}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prenom" className="mb-1.5 block text-sm font-medium text-[#6e5656]">
                      Prénom
                    </label>
                    <input
                      id="prenom"
                      name="prenom"
                      value={formData.prenom}
                      onChange={handleChange}
                      required
                      autoComplete="given-name"
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="nom" className="mb-1.5 block text-sm font-medium text-[#6e5656]">
                      Nom
                    </label>
                    <input
                      id="nom"
                      name="nom"
                      value={formData.nom}
                      onChange={handleChange}
                      required
                      autoComplete="family-name"
                      className={fieldClass}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="telephone" className="mb-1.5 block text-sm font-medium text-[#6e5656]">
                    Téléphone
                  </label>
                  <input
                    id="telephone"
                    name="telephone"
                    type="tel"
                    value={formData.telephone}
                    onChange={handleChange}
                    required
                    autoComplete="tel"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#6e5656]">
                    Email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    autoComplete="email"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-[#6e5656]">
                    Message <span className="font-normal text-[#6e5656]/45">(facultatif)</span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    rows="3"
                    className={`${fieldClass} resize-none`}
                    placeholder="Allergies, grossesse, envies particulières…"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex min-h-[56px] w-full items-center justify-center rounded-full bg-[#6e5656] px-6 py-3.5 font-body text-base font-semibold text-white disabled:opacity-50"
                >
                  {isLoading ? "Envoi en cours…" : "Confirmer la réservation"}
                </button>
              </form>
            )}

            {error && (
              <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {error}
              </p>
            )}

            {step < 3 && (
              <div className="mt-6 flex gap-3">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setStep((s) => s - 1);
                    }}
                    className="min-h-[52px] flex-1 rounded-full border border-[#6e5656]/15 font-body text-base font-semibold text-[#6e5656]"
                  >
                    Retour
                  </button>
                )}
                <button
                  type="button"
                  onClick={goNext}
                  className="min-h-[52px] flex-1 rounded-full bg-[#6e5656] font-body text-base font-semibold text-white"
                >
                  Continuer
                </button>
              </div>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep(2);
                }}
                className="mt-4 w-full font-body text-sm font-medium text-[#6e5656]/70"
              >
                Modifier la date ou l’heure
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default Contact;
