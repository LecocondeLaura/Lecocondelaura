import express from "express";
import OpenDay from "../models/OpenDay.js";
import Closure from "../models/Closure.js";
import Appointment from "../models/Appointment.js";
import { authenticateToken } from "../middleware/auth.js";
import {
  ALL_SLOT_TIMES,
  appointmentsConflict,
} from "../services/slotTimes.js";

const router = express.Router();
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const allowedSlots = new Set(ALL_SLOT_TIMES);

const todayStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const addDays = (dateStr, days) => {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const eachDate = (start, end) => {
  const dates = [];
  let cursor = start;
  while (cursor <= end) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return dates;
};

const normalizePayload = (body) => {
  const date = typeof body.date === "string" ? body.date.trim() : "";
  if (!DATE_RE.test(date)) return { error: "Date invalide" };

  let timeScope = "full";
  let openSlots = [];
  if (body.timeScope === "morning" || body.timeScope === "afternoon") {
    timeScope = body.timeScope;
  } else if (body.timeScope === "custom") {
    timeScope = "custom";
    const raw = Array.isArray(body.openSlots) ? body.openSlots : [];
    openSlots = [
      ...new Set(raw.filter((t) => typeof t === "string" && allowedSlots.has(t))),
    ];
    if (openSlots.length === 0) {
      return { error: "Sélectionnez au moins un créneau à ouvrir." };
    }
  }

  return { date, timeScope, openSlots };
};

const getUtcDayRange = (dateStr) => {
  const start = new Date(`${dateStr}T00:00:00.000Z`);
  const end = new Date(`${dateStr}T23:59:59.999Z`);
  return { start, end };
};

const filterPastSlots = (dateStr, slots) => {
  if (dateStr !== todayStr()) return slots;
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return slots.filter((time) => {
    const [h, m] = time.split(":").map(Number);
    return h * 60 + m > nowMinutes;
  });
};

async function remainingSlotsForPublicDate(dateStr, service) {
  const openSlots = await OpenDay.getPublicCandidateSlots(dateStr, todayStr());
  if (!openSlots || openSlots.length === 0) return [];

  const blockInfo = await Closure.getBlockInfoForDate(dateStr);
  const { start, end } = getUtcDayRange(dateStr);
  const reserved = await Appointment.find({
    date: { $gte: start, $lte: end },
    status: { $in: ["pending", "confirmed", "completed"] },
    carteCadeaux: { $ne: true },
  }).select("heure service");

  const candidateService = service || "";
  const freeSlots = openSlots.filter((time) => {
    if (blockInfo.blocked.has(time)) return false;
    return !reserved.some((apt) =>
      appointmentsConflict(time, candidateService, apt.heure, apt.service),
    );
  });
  return filterPastSlots(dateStr, freeSlots);
}

/** GET public — jours ouverts, avec créneaux encore libres */
router.get("/calendar", async (req, res) => {
  try {
    const from =
      typeof req.query.from === "string" && DATE_RE.test(req.query.from)
        ? req.query.from
        : todayStr();
    const to =
      typeof req.query.to === "string" && DATE_RE.test(req.query.to)
        ? req.query.to
        : addDays(from, 180);
    const service = typeof req.query.service === "string" ? req.query.service : "";

    const restrictToOpenDays = await OpenDay.hasUpcomingOpenDays(from);
    const candidateDates = restrictToOpenDays
      ? (
          await OpenDay.find({ date: { $gte: from, $lte: to } })
            .sort({ date: 1 })
            .lean()
        ).map((day) => day.date)
      : eachDate(from, to);

    const dates = [];
    for (const date of candidateDates) {
      const slots = await remainingSlotsForPublicDate(date, service);
      if (slots.length > 0) {
        dates.push({ date, slots });
      }
    }

    const nextSlot = dates[0]
      ? { date: dates[0].date, heure: dates[0].slots[0] }
      : null;

    res.json({ success: true, data: { dates, nextSlot } });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors du chargement des disponibilités",
      error: error.message,
    });
  }
});

/** GET admin — tous les jours ouverts */
router.get("/", authenticateToken, async (req, res) => {
  try {
    const days = await OpenDay.find({}).sort({ date: 1 }).lean();
    res.json({
      success: true,
      data: days.map((d) => ({
        ...d,
        slots: OpenDay.slotsForDoc(d),
      })),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors du chargement des jours ouverts",
      error: error.message,
    });
  }
});

/** POST admin — ouvrir un jour ou une plage */
router.post("/", authenticateToken, async (req, res) => {
  try {
    const startDate =
      typeof req.body.startDate === "string"
        ? req.body.startDate.trim()
        : typeof req.body.date === "string"
          ? req.body.date.trim()
          : "";
    const endDate =
      typeof req.body.endDate === "string" && req.body.endDate.trim()
        ? req.body.endDate.trim()
        : startDate;

    if (!DATE_RE.test(startDate) || !DATE_RE.test(endDate)) {
      return res.status(400).json({
        success: false,
        message: "Dates invalides",
      });
    }
    if (endDate < startDate) {
      return res.status(400).json({
        success: false,
        message: "La date de fin doit être après la date de début",
      });
    }

    const payload = normalizePayload({ ...req.body, date: startDate });
    if (payload.error) {
      return res.status(400).json({ success: false, message: payload.error });
    }

    const dates = eachDate(startDate, endDate);
    const saved = [];
    for (const date of dates) {
      const doc = await OpenDay.findOneAndUpdate(
        { date },
        {
          date,
          timeScope: payload.timeScope,
          openSlots: payload.openSlots,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      saved.push({
        ...doc.toObject(),
        slots: OpenDay.slotsForDoc(doc),
      });
    }

    res.status(201).json({
      success: true,
      message:
        saved.length > 1
          ? `${saved.length} jours ouverts à la réservation`
          : "Jour ouvert à la réservation",
      data: saved,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de l’ouverture des dates",
      error: error.message,
    });
  }
});

/** DELETE admin — refermer un jour */
router.delete("/:date", authenticateToken, async (req, res) => {
  try {
    const { date } = req.params;
    if (!DATE_RE.test(date)) {
      return res.status(400).json({ success: false, message: "Date invalide" });
    }
    const deleted = await OpenDay.findOneAndDelete({ date });
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Ce jour n’était pas ouvert",
      });
    }
    res.json({ success: true, message: "Jour refermé" });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de la fermeture du jour",
      error: error.message,
    });
  }
});

export default router;
export { remainingSlotsForPublicDate };
