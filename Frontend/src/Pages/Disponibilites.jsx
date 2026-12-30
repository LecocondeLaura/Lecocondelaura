import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import DashboardLayout from "../Components/Dashboard/DashboardLayout";
import API_BASE_URL from "../config/api.config.js";
import { useToast } from "../contexts/ToastContext";
import {
  AFTERNOON_SLOTS,
  ALL_SLOT_TIMES,
  MORNING_SLOTS,
  getBlockedSlots,
} from "../utils/appointmentSlots.js";

const PICKABLE_SLOTS = ALL_SLOT_TIMES.map((value) => {
  const [h, m] = value.split(":");
  const label = m === "00" ? `${Number(h)}h00` : `${Number(h)}h${m}`;
  return { value, label };
});

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const toDateStr = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const todayStr = () => toDateStr(new Date());

const slotsForScope = (scope, customSlots = []) => {
  if (scope === "morning") return [...MORNING_SLOTS];
  if (scope === "afternoon") return [...AFTERNOON_SLOTS];
  if (scope === "custom") {
    return ALL_SLOT_TIMES.filter((t) => customSlots.includes(t));
  }
  return [...ALL_SLOT_TIMES];
};

const detectScope = (slots) => {
  const set = new Set(slots);
  const same = (arr) =>
    arr.length === slots.length && arr.every((t) => set.has(t));
  if (same(ALL_SLOT_TIMES)) return "full";
  if (same(MORNING_SLOTS)) return "morning";
  if (same(AFTERNOON_SLOTS)) return "afternoon";
  return "custom";
};

const formatSlot = (value) => {
  const [h, m] = value.split(":");
  return m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
};

function Disponibilites() {
  const [openDays, setOpenDays] = useState([]);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState("");
  const [timeScope, setTimeScope] = useState("full");
  const [openSlots, setOpenSlots] = useState([...ALL_SLOT_TIMES]);
  const [rangeEnd, setRangeEnd] = useState("");
  const [saving, setSaving] = useState(false);
  const [dayAppointments, setDayAppointments] = useState([]);
  const { showSuccess, showError } = useToast();

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const load = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/availability`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) setOpenDays(data.data || []);
      else showError(data.message || "Impossible de charger les disponibilités");
    } catch {
      showError("Impossible de charger les disponibilités");
    }
  };

  const loadDayAppointments = async (dateStr) => {
    if (!dateStr) {
      setDayAppointments([]);
      return;
    }
    try {
      const res = await fetch(
        `${API_BASE_URL}/appointments/available/${dateStr}`,
      );
      const data = await res.json();
      setDayAppointments(data?.data?.reservedAppointments || []);
    } catch {
      setDayAppointments([]);
    }
  };

  const closeForm = () => {
    setSelectedDate("");
    setDayAppointments([]);
  };

  useEffect(() => {
    if (!selectedDate) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeForm();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedDate]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openByDate = useMemo(() => {
    const map = new Map();
    openDays.forEach((d) => map.set(d.date, d));
    return map;
  }, [openDays]);

  const monthCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startOffset; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(toDateStr(new Date(year, month, day)));
    }
    return cells;
  }, [cursor]);

  const selected = selectedDate ? openByDate.get(selectedDate) : null;

  const occupiedSlots = useMemo(() => {
    const occupied = new Set();
    dayAppointments.forEach((apt) => {
      if (!apt?.heure) return;
      getBlockedSlots(apt.heure, apt.service).forEach((t) => occupied.add(t));
    });
    return occupied;
  }, [dayAppointments]);

  const applySlots = (slots, scope = detectScope(slots)) => {
    setOpenSlots(slots);
    setTimeScope(scope);
  };

  const selectDay = (dateStr) => {
    setSelectedDate(dateStr);
    const existing = openByDate.get(dateStr);
    if (existing) {
      const slots =
        Array.isArray(existing.slots) && existing.slots.length > 0
          ? existing.slots
          : slotsForScope(existing.timeScope || "full", existing.openSlots || []);
      applySlots(slots, existing.timeScope || detectScope(slots));
    } else {
      applySlots([...ALL_SLOT_TIMES], "full");
    }
    setRangeEnd(dateStr);
    loadDayAppointments(dateStr);
  };

  const persistOpenDay = async (slots, { silent = false } = {}) => {
    if (!selectedDate) return false;
    if (slots.length === 0) {
      showError("Garde au moins un créneau ouvert, ou referme la journée.");
      return false;
    }
    const scope = detectScope(slots);
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/availability`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          startDate: selectedDate,
          endDate: selectedDate,
          timeScope: scope,
          openSlots: scope === "custom" ? slots : undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        if (!silent) showSuccess(data.message || "Créneaux enregistrés");
        applySlots(slots, scope);
        await load();
        return true;
      }
      showError(data.message || "Impossible d’enregistrer ces créneaux");
      return false;
    } catch {
      showError("Impossible d’enregistrer ces créneaux");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const canAutoSave = Boolean(selected) && (!rangeEnd || rangeEnd === selectedDate);

  const chooseScope = async (value) => {
    if (value === "custom") {
      setTimeScope("custom");
      return;
    }
    const previousSlots = openSlots;
    const previousScope = timeScope;
    const slots = slotsForScope(value);
    applySlots(slots, value);
    if (canAutoSave) {
      const ok = await persistOpenDay(slots, { silent: true });
      if (!ok) applySlots(previousSlots, previousScope);
    }
  };

  const toggleSlot = async (value) => {
    const previousSlots = openSlots;
    const previousScope = timeScope;
    const next = openSlots.includes(value)
      ? openSlots.filter((s) => s !== value)
      : [...openSlots, value].sort();
    applySlots(next, detectScope(next));
    if (canAutoSave) {
      const ok = await persistOpenDay(next, { silent: true });
      if (!ok) applySlots(previousSlots, previousScope);
    }
  };

  const handleOpen = async (e) => {
    e.preventDefault();
    if (!selectedDate) return;
    if (openSlots.length === 0) {
      showError("Cochez au moins un créneau à ouvrir");
      return;
    }
    setSaving(true);
    try {
      const scope = detectScope(openSlots);
      const res = await fetch(`${API_BASE_URL}/availability`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          startDate: selectedDate,
          endDate: rangeEnd || selectedDate,
          timeScope: scope,
          openSlots: scope === "custom" ? openSlots : undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showSuccess(data.message || "Dates ouvertes");
        await load();
        closeForm();
      } else {
        showError(data.message || "Impossible d’ouvrir ces dates");
      }
    } catch {
      showError("Impossible d’ouvrir ces dates");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = async () => {
    if (!selectedDate) return;
    if (!window.confirm("Refermer ce jour à la réservation en ligne ?")) return;
    try {
      const res = await fetch(`${API_BASE_URL}/availability/${selectedDate}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        showSuccess("Jour refermé");
        applySlots([...ALL_SLOT_TIMES], "full");
        await load();
        closeForm();
      } else {
        showError(data.message || "Impossible de refermer ce jour");
      }
    } catch {
      showError("Impossible de refermer ce jour");
    }
  };

  const monthLabel = cursor.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });

  const scopeLabel = (day) => {
    if (!day) return "Fermé";
    if (day.timeScope === "morning") return "Matinée ouverte";
    if (day.timeScope === "afternoon") return "Après-midi ouvert";
    if (day.timeScope === "custom") return "Créneaux choisis";
    return "Journée ouverte";
  };

  const openSlotsLabel =
    openSlots.length === 0
      ? "Aucun créneau ouvert"
      : openSlots.map(formatSlot).join(" · ");

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <div className="relative mb-8 overflow-hidden rounded-2xl bg-gradient-to-br from-[#8b6f6f] via-[#9a7a7a] to-[#7a5f5f] p-8 text-white shadow-xl sm:rounded-3xl sm:p-10">
          <h1 className="flex items-center gap-3 text-3xl font-black sm:text-4xl">
            <span className="rounded-xl bg-white/20 p-2.5">
              <CalendarDaysIcon className="h-8 w-8" />
            </span>
            Disponibilités
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-white/90">
            L’agenda en ligne est fermé par défaut. Ouvre uniquement les jours
            où tu veux recevoir des réservations. Les jours ouverts
            apparaissent en vert sur ton agenda, les jours fermés en gris.
          </p>
        </div>

        <div>
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setCursor(
                    new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1),
                  )
                }
                className="rounded-xl border border-gray-200 p-2 text-[#8b6f6f] hover:bg-[#faf6f4]"
                aria-label="Mois précédent"
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>
              <p className="text-lg font-semibold capitalize text-[#6e5656]">
                {monthLabel}
              </p>
              <button
                type="button"
                onClick={() =>
                  setCursor(
                    new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1),
                  )
                }
                className="rounded-xl border border-gray-200 p-2 text-[#8b6f6f] hover:bg-[#faf6f4]"
                aria-label="Mois suivant"
              >
                <ChevronRightIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wide text-gray-400">
              {WEEKDAYS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((dateStr, i) => {
                if (!dateStr) return <span key={`empty-${i}`} />;
                const isOpen = openByDate.has(dateStr);
                const isPast = dateStr < todayStr();
                const isSelected = selectedDate === dateStr;
                return (
                  <button
                    key={dateStr}
                    type="button"
                    disabled={isPast}
                    onClick={() => selectDay(dateStr)}
                    className={`min-h-[52px] rounded-xl text-sm font-semibold transition ${
                      isSelected
                        ? "bg-[#6e5656] text-white"
                        : isOpen
                          ? "bg-[#c3cdb4] text-[#3f4a36] hover:bg-[#b5c0a4]"
                          : "bg-gray-50 text-gray-500 hover:bg-gray-100"
                    } ${isPast ? "cursor-not-allowed opacity-35" : ""}`}
                  >
                    {Number(dateStr.slice(-2))}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-sm text-gray-500">
              Touche un jour pour l’ouvrir. Vert = ouvert aux clientes. Gris =
              fermé.
            </p>
          </div>
        </div>
      </div>

      {selectedDate && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closeForm}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="disponibilites-popup-title"
            className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-[#c97886]">
                  Tu as choisi ce jour
                </p>
                <h2
                  id="disponibilites-popup-title"
                  className="mt-1 text-xl font-semibold capitalize text-[#6e5656]"
                >
                  {new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
                    "fr-FR",
                    {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    },
                  )}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {scopeLabel(selected)}
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl p-2 text-[#8b6f6f] hover:bg-[#faf6f4]"
                aria-label="Fermer"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <form
              onSubmit={handleOpen}
              className="space-y-5 overflow-y-auto px-5 py-4"
            >
              <div>
                <p className="mb-2 text-sm font-semibold text-[#47403B]">
                  Quels horaires ouvrir ?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ["full", "Journée"],
                    ["morning", "Matinée"],
                    ["afternoon", "Après-midi"],
                    ["custom", "Créneaux"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => chooseScope(value)}
                      className={`min-h-[48px] rounded-xl px-3 py-2.5 text-sm font-semibold ${
                        timeScope === value
                          ? "bg-[#6e5656] text-white"
                          : "bg-[#faf6f4] text-[#6e5656]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm text-gray-500">
                  Touche un créneau pour l’ouvrir ou le fermer.
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PICKABLE_SLOTS.map((slot) => {
                    const isOpen = openSlots.includes(slot.value);
                    const isBusy = occupiedSlots.has(slot.value);
                    return (
                      <button
                        key={slot.value}
                        type="button"
                        onClick={() => toggleSlot(slot.value)}
                        className={`min-h-[48px] rounded-lg px-2 py-2 text-sm font-medium ${
                          isOpen
                            ? isBusy
                              ? "bg-[#e7dfd6] text-[#6e5656]"
                              : "bg-[#c3cdb4] text-[#3f4a36]"
                            : "bg-gray-100 text-gray-400"
                        }`}
                      >
                        <span className="block">{slot.label}</span>
                        {isBusy && (
                          <span className="block text-[10px] font-semibold uppercase tracking-wide">
                            RDV
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-sm text-[#6e5656]">{openSlotsLabel}</p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#47403B]">
                  Ouvrir aussi jusqu’au
                </label>
                <input
                  type="date"
                  min={selectedDate}
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#8b6f6f]"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-[#8b6f6f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7a5f5f] disabled:opacity-50"
              >
                {saving
                  ? "Enregistrement…"
                  : selected
                    ? "Enregistrer les créneaux"
                    : "Ouvrir à la réservation"}
              </button>

              {selected && (
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-[#8b6f6f] hover:bg-[#faf6f4]"
                >
                  Refermer ce jour
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default Disponibilites;
