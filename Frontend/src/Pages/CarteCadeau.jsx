import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftIcon,
  GiftIcon,
  PhoneIcon,
} from "@heroicons/react/24/outline";
import { addAppointment } from "../utils/appointments";
import { BOOKING_SERVICES, getCatalogPrice } from "../Data/bookingServices.js";
import {
  getPromoForService,
  useActivePromotions,
} from "../hooks/useActivePromotions.js";
import PromoPrice from "../Components/UI/PromoPrice";

function CarteCadeau() {
  const navigate = useNavigate();
  const [service, setService] = useState("");
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    telephone: "",
    email: "",
    message: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [resetIn, setResetIn] = useState(30);
  const promoMap = useActivePromotions();

  const resetGiftForm = () => {
    setIsSubmitted(false);
    setService("");
    setFormData({
      nom: "",
      prenom: "",
      telephone: "",
      email: "",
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
      resetGiftForm();
    }, 30000);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSubmitted]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!service) {
      setError("Choisissez le soin à offrir.");
      return;
    }
    setIsLoading(true);
    try {
      await addAppointment({
        ...formData,
        service,
        carteCadeaux: true,
      });
      setIsSubmitted(true);
    } catch (err) {
      setError(
        err.message ||
          "La demande n’a pas pu être envoyée. Vous pouvez aussi appeler Laura.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const fieldClass =
    "w-full rounded-2xl border-2 border-[#6e5656]/15 bg-white px-5 py-4 font-body text-lg text-[#2f2826] outline-none transition focus:border-[#c97886] focus:ring-4 focus:ring-[#f0cfcf]/70";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#faf6f4] px-4 pb-20 pt-28 sm:px-6">
      <div className="relative mx-auto max-w-3xl">
        <button
          type="button"
          onClick={() => {
            if (window.history.length > 1) navigate(-1);
            else navigate("/contact");
          }}
          className="mb-6 inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#6e5656]/15 bg-white px-5 py-2.5 font-body text-base font-semibold text-[#6e5656]"
        >
          <ArrowLeftIcon className="h-5 w-5" />
          Retour
        </button>

        <header className="mb-10 text-center">
          <p className="font-display text-sm tracking-[0.25em] text-[#c97886] uppercase">
            Offrir un moment
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium text-[#6e5656] sm:text-5xl">
            Carte cadeau
          </h1>
          <p className="mx-auto mt-4 font-body text-lg leading-relaxed text-[#6e5656]/75">
            Choisissez un soin et laissez vos coordonnées. Vous recevrez un
            email avec les informations de paiement. Après le règlement, votre
            carte cadeau vous sera envoyée par email.
          </p>
        </header>

        <a
          href="tel:0787984341"
          className="mb-8 flex min-h-[64px] items-center justify-center gap-3 rounded-2xl bg-[#6e5656] px-4 py-4 text-center font-body text-base font-semibold text-white shadow-lg sm:px-6 sm:text-lg"
        >
          <PhoneIcon className="h-7 w-7" />
          Appeler Laura — 07 87 98 43 41
        </a>

        {isSubmitted ? (
          <div className="rounded-[2rem] bg-white p-8 text-center shadow-lg sm:p-12">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#f0cfcf]">
              <GiftIcon className="h-8 w-8 text-[#c97886]" />
            </div>
            <h2 className="font-display text-3xl text-[#6e5656]">
              Demande envoyée
            </h2>
            <p className="mx-auto mt-3 max-w-md font-body text-lg text-[#6e5656]/70">
              Un email vient de vous être envoyé avec les informations de
              paiement. Une fois le virement effectué, votre carte cadeau vous
              sera envoyée par email.
            </p>
            <button
              type="button"
              onClick={resetGiftForm}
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
          <form
            onSubmit={handleSubmit}
            className="space-y-8 rounded-[2rem] bg-white p-4 shadow-lg sm:p-10"
          >
            <fieldset>
              <legend className="mb-4 font-body text-xl font-semibold text-[#6e5656]">
                1. Quel soin offrir ?
              </legend>
              <div className="grid gap-3">
                {BOOKING_SERVICES.map((name) => {
                  const catalog = getCatalogPrice(name);
                  const promo = getPromoForService(promoMap, name, {
                    giftCard: true,
                  });
                  const selected = service === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setService(name)}
                      className={`flex min-h-[72px] items-center justify-between rounded-2xl border-2 px-5 py-4 text-left transition ${
                        selected
                          ? "border-[#c97886] bg-[#f0cfcf]/40"
                          : "border-[#6e5656]/10 bg-[#faf6f4] hover:border-[#e8a8b2]"
                      }`}
                    >
                      <span className="min-w-0 flex-1 break-words pr-3 font-body text-base font-medium text-[#6e5656] sm:text-lg">
                        {name}
                      </span>
                      {catalog != null && (
                        <PromoPrice
                          catalog={catalog}
                          price={promo?.price}
                          badge={promo?.badge}
                          size="md"
                          align="end"
                          className="shrink-0"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="mb-2 font-body text-xl font-semibold text-[#6e5656]">
                2. Vos coordonnées
              </legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="prenom"
                    className="mb-2 block text-base font-medium text-[#6e5656]"
                  >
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
                  <label
                    htmlFor="nom"
                    className="mb-2 block text-base font-medium text-[#6e5656]"
                  >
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
                <label
                  htmlFor="telephone"
                  className="mb-2 block text-base font-medium text-[#6e5656]"
                >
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
                  inputMode="tel"
                  className={fieldClass}
                />
              </div>
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-base font-medium text-[#6e5656]"
                >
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
                <label
                  htmlFor="message"
                  className="mb-2 block text-base font-medium text-[#6e5656]"
                >
                  Message{" "}
                  <span className="font-normal text-[#6e5656]/50">
                    (facultatif)
                  </span>
                </label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  rows="3"
                  className={`${fieldClass} resize-none`}
                  placeholder="Pour qui est la carte, une date souhaitée…"
                />
              </div>
            </fieldset>

            {error && (
              <p
                className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
                role="alert"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="flex min-h-[60px] w-full items-center justify-center rounded-full bg-[#6e5656] px-6 py-4 font-body text-lg font-semibold text-white disabled:opacity-50"
            >
              {isLoading ? "Envoi en cours…" : "Envoyer ma demande"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default CarteCadeau;
