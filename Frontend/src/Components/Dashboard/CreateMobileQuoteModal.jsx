import React, { useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import API_BASE_URL from "../../config/api.config.js";

const emptyForm = {
  entreprise: "",
  typeEtablissement: "",
  contactNom: "",
  email: "",
  telephone: "",
  lieu: "",
  dateSouhaitee: "",
  nombrePersonnes: "",
  message: "",
  notesInternes: "",
};

const fieldClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2a9d8f] focus:ring-2 focus:ring-[#2a9d8f]/20";

function CreateMobileQuoteModal({ isOpen, onClose, onSuccess }) {
  const [form, setForm] = useState(emptyForm);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetAndClose = () => {
    setForm(emptyForm);
    setError("");
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/mobile-quotes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (data.success) {
        setForm(emptyForm);
        onSuccess?.(data.data);
        onClose();
      } else {
        setError(data.message || "Impossible d'enregistrer la demande");
      }
    } catch {
      setError("Impossible d'enregistrer la demande. Réessaie dans un instant.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#2f2826]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <button
        type="button"
        className="absolute inset-0"
        aria-label="Fermer"
        onClick={resetAndClose}
      />
      <div className="relative z-10 flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 bg-gradient-to-br from-[#2a9d8f] to-[#1d6f64] p-4 sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
              Head Spa Mobile
            </p>
            <h2 className="text-xl font-black text-white sm:text-2xl">
              Enregistrer une demande
            </h2>
            <p className="mt-1 text-sm text-white/85">
              Pour une entreprise, un hôtel ou un EHPAD qui t’a contactée.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-lg bg-white/20 p-2 text-white hover:bg-white/30"
            aria-label="Fermer"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6"
        >
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">
              Nom de l&apos;établissement *
            </label>
            <input
              name="entreprise"
              required
              value={form.entreprise}
              onChange={handleChange}
              className={fieldClass}
              placeholder="Ex : Résidence Les Lilas, Hôtel Atlantic…"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">
              Type d&apos;établissement *
            </label>
            <select
              name="typeEtablissement"
              required
              value={form.typeEtablissement}
              onChange={handleChange}
              className={fieldClass}
            >
              <option value="">Choisir…</option>
              <option value="entreprise">Entreprise</option>
              <option value="hotel_spa">Hôtel &amp; Spa</option>
              <option value="ephad">EHPAD</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">
              Prénom et nom du contact *
            </label>
            <input
              name="contactNom"
              required
              value={form.contactNom}
              onChange={handleChange}
              className={fieldClass}
              placeholder="Ex : Marie Dupont"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-gray-700">
                Email *
              </label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                className={fieldClass}
                placeholder="contact@entreprise.fr"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-gray-700">
                Téléphone *
              </label>
              <input
                type="tel"
                name="telephone"
                required
                value={form.telephone}
                onChange={handleChange}
                className={fieldClass}
                placeholder="06 12 34 56 78"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">
              Ville *
            </label>
            <input
              name="lieu"
              required
              value={form.lieu}
              onChange={handleChange}
              className={fieldClass}
              placeholder="Ex : Jonzac, Saintes…"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-gray-700">
                Date souhaitée
              </label>
              <input
                type="date"
                name="dateSouhaitee"
                value={form.dateSouhaitee}
                onChange={handleChange}
                className={fieldClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-gray-700">
                Nombre de personnes
              </label>
              <input
                name="nombrePersonnes"
                value={form.nombrePersonnes}
                onChange={handleChange}
                className={fieldClass}
                placeholder="Ex : 8, 12…"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">
              Message / besoin
            </label>
            <textarea
              name="message"
              rows={3}
              value={form.message}
              onChange={handleChange}
              className={`${fieldClass} resize-none`}
              placeholder="Besoin, fréquence, précisions…"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">
              Note interne
            </label>
            <textarea
              name="notesInternes"
              rows={2}
              value={form.notesInternes}
              onChange={handleChange}
              className={`${fieldClass} resize-none`}
              placeholder="Ex : appel reçu le matin, rappeler après 17h…"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="rounded-xl bg-[#2a9d8f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1d6f64] disabled:opacity-50"
            >
              {isLoading ? "Enregistrement…" : "Enregistrer la demande"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateMobileQuoteModal;
