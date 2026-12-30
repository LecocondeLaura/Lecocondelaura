import React, { useCallback, useEffect, useState } from "react";
import {
  PaperAirplaneIcon,
  PlusIcon,
  TagIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import DashboardLayout from "../Components/Dashboard/DashboardLayout";
import CreatePromoModal from "../Components/Dashboard/CreatePromoModal";
import BroadcastMessageModal from "../Components/Dashboard/BroadcastMessageModal";
import API_BASE_URL from "../config/api.config.js";
import { useToast } from "../contexts/ToastContext";
import { BOOKING_SERVICES } from "../Data/bookingServices.js";

const emptyForm = {
  title: "",
  discountValue: "10",
  services: [...BOOKING_SERVICES],
  applyToGiftCards: true,
  startsAt: "",
  endsAt: "",
  active: true,
};

const SERVICE_SHORT = {
  "Head Spa Kodomo - 60min (enfant)": "Kodomo",
  "Head Spa Soin Découverte - 30min": "Découverte",
  "Head Spa Rituel Détente - 60min": "Détente",
  "Head Spa Rituel Ultime - 90min": "Ultime",
};

function formatDateInput(value) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

function Promotions() {
  const { showSuccess, showError } = useToast();
  const [promotions, setPromotions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [recipients, setRecipients] = useState({
    count: 0,
    smsConfigured: false,
  });

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const [promoRes, recRes] = await Promise.all([
        fetch(`${API_BASE_URL}/promotions`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE_URL}/promotions/recipients`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const promoData = await promoRes.json();
      const recData = await recRes.json();
      if (promoData.success) setPromotions(promoData.data || []);
      if (recData.success) setRecipients(recData.data);
    } catch {
      showError("Impossible de charger les promotions");
    }
  }, [showError]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }
    fetch(`${API_BASE_URL}/auth/verify`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          localStorage.removeItem("token");
          window.location.href = "/login";
        } else load();
      })
      .catch(() => {
        localStorage.removeItem("token");
        window.location.href = "/login";
      });
  }, [load]);

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const startEdit = (promo) => {
    setEditingId(promo._id);
    setForm({
      title: promo.title || "",
      discountValue: String(promo.discountValue ?? ""),
      services: promo.services || [],
      applyToGiftCards: promo.applyToGiftCards !== false,
      startsAt: formatDateInput(promo.startsAt),
      endsAt: formatDateInput(promo.endsAt),
      active: promo.active !== false,
    });
    setModalOpen(true);
  };

  const savePromo = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        title: form.title.trim() || `Offre -${form.discountValue} %`,
        discountType: "percent",
        discountValue: Number(form.discountValue),
        services: form.services,
        applyToGiftCards: form.applyToGiftCards,
        startsAt: form.startsAt || null,
        endsAt: form.endsAt || null,
        active: form.active,
      };
      const res = await fetch(
        editingId
          ? `${API_BASE_URL}/promotions/${editingId}`
          : `${API_BASE_URL}/promotions`,
        {
          method: editingId ? "PATCH" : "POST",
          headers: authHeaders(),
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!data.success) {
        showError(data.message || "Impossible d’enregistrer la promotion");
        return;
      }
      showSuccess(editingId ? "Promotion mise à jour" : "Promotion enregistrée");
      closeModal();
      await load();
    } catch {
      showError("Impossible d’enregistrer la promotion");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (promo) => {
    try {
      const res = await fetch(`${API_BASE_URL}/promotions/${promo._id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          ...promo,
          active: !promo.active,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        showError(data.message || "Impossible de modifier la promotion");
        return;
      }
      await load();
    } catch {
      showError("Impossible de modifier la promotion");
    }
  };

  const removePromo = async (promo) => {
    if (!window.confirm(`Supprimer la promotion « ${promo.title} » ?`)) return;
    try {
      const res = await fetch(`${API_BASE_URL}/promotions/${promo._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      const data = await res.json();
      if (!data.success) {
        showError(data.message || "Suppression impossible");
        return;
      }
      showSuccess("Promotion supprimée");
      await load();
    } catch {
      showError("Suppression impossible");
    }
  };

  const sendBroadcast = async ({ testTo } = {}) => {
    try {
      setSending(true);
      const res = await fetch(`${API_BASE_URL}/promotions/broadcast`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          message: broadcastMessage,
          ...(testTo ? { testTo } : {}),
        }),
      });
      const data = await res.json();
      if (!data.success) {
        showError(data.message || "Envoi impossible");
        return;
      }
      const r = data.data;
      if (testTo) {
        showSuccess(`Test envoyé à ${testTo}`);
        return;
      }
      if (r.smsConfigured) {
        showSuccess(`Envoyé : ${r.smsSent} SMS, ${r.emailSent} emails`);
      } else {
        showSuccess(
          `Message envoyé par email à ${r.emailSent} cliente${
            r.emailSent > 1 ? "s" : ""
          }`,
        );
      }
      setBroadcastMessage("");
      if (!testTo) setBroadcastOpen(false);
    } catch {
      showError("Envoi impossible");
    } finally {
      setSending(false);
    }
  };

  const handleTestBroadcast = async () => {
    const testTo = window.prompt(
      "Email de test (une seule personne) :",
      "lecocondelaura17@gmail.com",
    );
    if (!testTo) return;
    await sendBroadcast({ testTo: testTo.trim() });
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (
      !window.confirm(
        `Envoyer ce message à ${recipients.count} cliente${
          recipients.count > 1 ? "s" : ""
        } par email ?`,
      )
    ) {
      return;
    }
    await sendBroadcast();
  };

  const activeCount = promotions.filter((promo) => promo.active).length;

  return (
    <DashboardLayout>
      <div className="w-full space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-black text-[#8b6f6f] sm:text-4xl">
              Promotions
            </h1>
            <p className="mt-2 text-sm text-gray-600 sm:text-base">
              Créez une offre, par exemple -10 %. Elle apparaît sur les cards
              des soins, à la réservation et dans les emails.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setBroadcastOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#8b6f6f] bg-white px-4 py-2.5 text-sm font-semibold text-[#8b6f6f] shadow-sm transition hover:bg-[#faf6f6]"
            >
              <PaperAirplaneIcon className="h-4 w-4" />
              Message aux clientes
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#8b6f6f] px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#7a5f5f]"
            >
              <PlusIcon className="h-4 w-4" />
              Nouvelle promo
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#f0cfcf]/70 bg-white px-4 py-3 shadow-sm">
            <p className="text-xs text-gray-500">Offres</p>
            <p className="text-2xl font-black text-[#8b6f6f]">
              {promotions.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#f0cfcf]/70 bg-white px-4 py-3 shadow-sm">
            <p className="text-xs text-gray-500">Actives</p>
            <p className="text-2xl font-black text-[#c97886]">{activeCount}</p>
          </div>
          <div className="rounded-2xl border border-[#f0cfcf]/70 bg-white px-4 py-3 shadow-sm">
            <p className="text-xs text-gray-500">Clientes joignables</p>
            <p className="text-2xl font-black text-[#8b6f6f]">
              {recipients.count}
            </p>
          </div>
        </div>

        {promotions.length === 0 ? (
          <div className="rounded-[1.5rem] border border-dashed border-[#e8a8b2] bg-white px-6 py-10 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f0cfcf]/70">
              <TagIcon className="h-6 w-6 text-[#c97886]" />
            </div>
            <h2 className="text-lg font-black text-[#8b6f6f]">
              Aucune promo pour le moment
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              Cliquez sur Nouvelle promo, indiquez le pourcentage, et l’offre
              s’affichera sur le site.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#6e5656] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#c97886]"
            >
              <PlusIcon className="h-4 w-4" />
              Créer ma première promo
            </button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {promotions.map((promo) => (
              <article
                key={promo._id}
                className="overflow-hidden rounded-2xl border border-[#f0cfcf]/80 bg-white shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 bg-gradient-to-br from-[#fdf6f5] to-[#f8e4e6] px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-[#6e5656]">
                      {promo.title}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#c97886]">
                      {promo.active ? "En ligne" : "En pause"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#c97886] px-2 py-0.5 text-xs font-bold text-white">
                    -{promo.discountValue} %
                  </span>
                </div>
                <div className="space-y-2 px-3.5 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(promo.services || []).map((name) => (
                      <span
                        key={name}
                        className="rounded-full bg-[#faf6f4] px-2 py-0.5 text-[11px] font-semibold text-[#6e5656]"
                      >
                        {SERVICE_SHORT[name] || name}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-gray-500">
                    {promo.applyToGiftCards !== false
                      ? "Cartes cadeaux incluses"
                      : "Soins uniquement"}
                    {promo.endsAt
                      ? ` · jusqu’au ${new Date(promo.endsAt).toLocaleDateString("fr-FR")}`
                      : ""}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(promo)}
                      className="rounded-lg bg-[#faf6f4] px-2.5 py-1.5 text-xs font-semibold text-[#6e5656]"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(promo)}
                      className="rounded-lg bg-[#f0cfcf]/55 px-2.5 py-1.5 text-xs font-semibold text-[#8b6f6f]"
                    >
                      {promo.active ? "Pause" : "Activer"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removePromo(promo)}
                      className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700"
                      aria-label="Supprimer"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <CreatePromoModal
        isOpen={modalOpen}
        onClose={closeModal}
        form={form}
        setForm={setForm}
        editing={Boolean(editingId)}
        saving={saving}
        onSubmit={savePromo}
      />
      <BroadcastMessageModal
        isOpen={broadcastOpen}
        onClose={() => setBroadcastOpen(false)}
        message={broadcastMessage}
        setMessage={setBroadcastMessage}
        recipients={recipients}
        sending={sending}
        onSubmit={handleBroadcast}
        onTest={handleTestBroadcast}
      />
    </DashboardLayout>
  );
}

export default Promotions;
