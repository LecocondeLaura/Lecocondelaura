import React, { useEffect } from "react";
import { PaperAirplaneIcon, XMarkIcon } from "@heroicons/react/24/outline";

function BroadcastMessageModal({
  isOpen,
  onClose,
  message,
  setMessage,
  recipients,
  sending,
  onSubmit,
  onTest,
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2f2826]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-t-[2rem] bg-white shadow-2xl sm:rounded-[2rem]"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="broadcast-modal-title"
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-[#f0cfcf] via-[#e8b8be] to-[#c97886] px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/80">
                Envoi exceptionnel
              </p>
              <h3
                id="broadcast-modal-title"
                className="mt-1 flex items-center gap-2 text-2xl font-black text-white"
              >
                <PaperAirplaneIcon className="h-6 w-6" />
                Message aux clientes
              </h3>
              <p className="mt-2 text-sm text-white/85">
                {recipients.count} cliente{recipients.count > 1 ? "s" : ""} avec
                un email.
                {recipients.smsConfigured
                  ? " Le message partira aussi par SMS si un numéro est connu."
                  : " Le message partira par email."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-white/20 p-2 text-white transition hover:bg-white/30"
              aria-label="Fermer"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-5 sm:p-6">
          <textarea
            required
            rows={6}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-2xl border border-[#6e5656]/10 bg-[#faf6f4] px-4 py-3 text-sm outline-none focus:border-[#c97886] focus:bg-white focus:ring-4 focus:ring-[#f0cfcf]/70"
            placeholder="Exemple : -10 % sur les soins jusqu’à dimanche."
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="submit"
              disabled={sending || recipients.count === 0}
              className="flex-1 rounded-2xl bg-[#6e5656] px-5 py-3 font-semibold text-white transition hover:bg-[#c97886] disabled:opacity-60"
            >
              {sending ? "Envoi…" : "Envoyer à toutes"}
            </button>
            <button
              type="button"
              disabled={sending || message.trim().length < 5}
              onClick={onTest}
              className="rounded-2xl border border-[#8b6f6f] px-5 py-3 font-semibold text-[#8b6f6f] hover:bg-[#faf6f6] disabled:opacity-60"
            >
              Envoyer un test
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BroadcastMessageModal;
