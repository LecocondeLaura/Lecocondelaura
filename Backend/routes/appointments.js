import express from "express";
import path from "path";
import Appointment from "../models/Appointment.js";
import MobileQuote from "../models/MobileQuote.js";
import { authenticateToken, getUserFromOptionalToken } from "../middleware/auth.js";
import {
  sendAppointmentNotification,
  sendClientConfirmationEmail,
  sendGiftCardRequestEmail,
  sendGiftCardEmail,
  sendCancellationEmail,
  sendCancellationNotification,
  sendGiftCardReminderEmail,
  sendFollowUpEmail,
  sendRescheduleEmail,
} from "../services/emailService.js";
import {
  getAppointmentAmount,
  getCatalogPrice,
  quoteService,
} from "../services/pricing.js";
import {
  generateGiftCardPDF,
  generateGiftCardPDFFromImage,
  getCustomGiftCardImage,
} from "../services/giftCardService.js";
import Closure from "../models/Closure.js";
import OpenDay from "../models/OpenDay.js";
import { ALL_SLOT_TIMES } from "../services/slotTimes.js";

const router = express.Router();

const isDateOnlyString = (value) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

const getUtcDayRange = (dateInput) => {
  if (isDateOnlyString(dateInput)) {
    return {
      start: new Date(`${dateInput}T00:00:00.000Z`),
      end: new Date(`${dateInput}T23:59:59.999Z`),
    };
  }

  const dateObj = new Date(dateInput);
  const start = new Date(dateObj);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(dateObj);
  end.setUTCHours(23, 59, 59, 999);
  return { start, end };
};

const normalizeGiftCardCode = (value) =>
  String(value || "")
    .trim()
    .toUpperCase();

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const giftCardCodeQuery = (code) => ({
  carteCadeaux: true,
  codeCarteCadeau: new RegExp(`^${escapeRegex(normalizeGiftCardCode(code))}$`, "i"),
});

async function findGiftCardByCode(code, excludeId = null) {
  const normalized = normalizeGiftCardCode(code);
  if (!normalized) return null;
  const query = giftCardCodeQuery(normalized);
  if (excludeId) query._id = { $ne: excludeId };
  return Appointment.findOne(query);
}

async function appointmentUsesGiftCardCode(code, excludeId = null) {
  const normalized = normalizeGiftCardCode(code);
  if (!normalized) return false;
  const query = {
    carteCadeaux: { $ne: true },
    moyenPaiement: "carte_cadeaux",
    codeCarteCadeau: new RegExp(`^${escapeRegex(normalized)}$`, "i"),
  };
  if (excludeId) query._id = { $ne: excludeId };
  return Boolean(await Appointment.exists(query));
}

async function releaseGiftCardIfUnused(code, excludeAppointmentId = null) {
  const giftCard = await findGiftCardByCode(code);
  if (!giftCard || !giftCard.carteCadeauUtilisee) return;
  const stillUsed = await appointmentUsesGiftCardCode(
    code,
    excludeAppointmentId,
  );
  if (!stillUsed) {
    giftCard.carteCadeauUtilisee = false;
    await giftCard.save();
  }
}

async function reconcileUsedGiftCards() {
  const payments = await Appointment.find({
    carteCadeaux: { $ne: true },
    moyenPaiement: "carte_cadeaux",
    codeCarteCadeau: { $exists: true, $nin: [null, ""] },
  }).select("codeCarteCadeau");

  for (const payment of payments) {
    const giftCard = await findGiftCardByCode(payment.codeCarteCadeau);
    if (giftCard && !giftCard.carteCadeauUtilisee) {
      giftCard.carteCadeauUtilisee = true;
      await giftCard.save();
    }
  }
}

const normalizeDateForStorage = (dateInput) => {
  if (isDateOnlyString(dateInput)) {
    return new Date(`${dateInput}T12:00:00.000Z`);
  }
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}T/.test(dateInput)) {
    const dayPart = dateInput.slice(0, 10);
    if (isDateOnlyString(dayPart)) {
      return new Date(`${dayPart}T12:00:00.000Z`);
    }
  }
  const parsed = new Date(dateInput);
  const y = parsed.getUTCFullYear();
  const m = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  const d = String(parsed.getUTCDate()).padStart(2, "0");
  return new Date(`${y}-${m}-${d}T12:00:00.000Z`);
};

// GET - Récupérer tous les rendez-vous (protégé)
router.get("/", authenticateToken, async (req, res) => {
  try {
    await reconcileUsedGiftCards();
    const appointments = await Appointment.find()
      .sort({ date: 1, heure: 1 })
      .select("-__v");
    res.json({ success: true, data: appointments });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération des rendez-vous",
      error: error.message,
    });
  }
});

// Retourne le lundi 00:00:00 de la semaine ISO (year, week)
function getMondayOfISOWeek(year, week) {
  const jan4 = new Date(year, 0, 4);
  const dayOfJan4 = jan4.getDay();
  const mondayOffset = dayOfJan4 === 0 ? -6 : 1 - dayOfJan4;
  const mondayOfWeek1 = new Date(year, 0, 4 + mondayOffset);
  const monday = new Date(mondayOfWeek1);
  monday.setDate(mondayOfWeek1.getDate() + (week - 1) * 7);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

// GET - Chiffre d'affaires semaine et mois (RDV payés, protégé)
// Query: weekYear, week (ISO 1-53), year, month (1-12) — défaut = période courante
router.get("/stats/revenue", authenticateToken, async (req, res) => {
  try {
    const now = new Date();
    const weekYear = req.query.weekYear != null ? parseInt(req.query.weekYear, 10) : now.getFullYear();
    const weekNum = req.query.week != null ? parseInt(req.query.week, 10) : null;
    const monthYear = req.query.year != null ? parseInt(req.query.year, 10) : now.getFullYear();
    const monthNum = req.query.month != null ? parseInt(req.query.month, 10) : null;

    let startOfWeek;
    let endOfWeek;
    if (weekNum != null && !Number.isNaN(weekNum) && weekNum >= 1 && weekNum <= 53) {
      startOfWeek = getMondayOfISOWeek(weekYear, weekNum);
      endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);
    } else {
      const dayOfWeek = now.getDay();
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() + mondayOffset);
      startOfWeek.setHours(0, 0, 0, 0);
      endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);
    }

    const month = monthNum != null && !Number.isNaN(monthNum) && monthNum >= 1 && monthNum <= 12
      ? monthNum - 1
      : now.getMonth();
    const year = !Number.isNaN(monthYear) ? monthYear : now.getFullYear();
    const startOfMonth = new Date(year, month, 1, 0, 0, 0, 0);
    const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

    // Massages : exclure les séances réglées avec une carte cadeau (déjà comptées à la vente du bon)
    const paidMassageFilter = {
      paiementEffectue: true,
      status: { $in: ["pending", "confirmed", "completed"] },
      carteCadeaux: false,
      moyenPaiement: { $ne: "carte_cadeaux" },
    };
    const paidGiftCardFilter = {
      paiementEffectue: true,
      carteCadeaux: true,
    };

    const [
      massageWeek,
      massageMonth,
      giftCardsWeek,
      giftCardsMonth,
      mobileQuotesPaid,
    ] = await Promise.all([
      Appointment.find({
        ...paidMassageFilter,
        date: { $gte: startOfWeek, $lte: endOfWeek },
      }).select("service montant"),
      Appointment.find({
        ...paidMassageFilter,
        date: { $gte: startOfMonth, $lte: endOfMonth },
      }).select("service montant"),
      Appointment.find({
        ...paidGiftCardFilter,
        createdAt: { $gte: startOfWeek, $lte: endOfWeek },
      }).select("service montant"),
      Appointment.find({
        ...paidGiftCardFilter,
        createdAt: { $gte: startOfMonth, $lte: endOfMonth },
      }).select("service montant"),
      MobileQuote.find({
        $or: [
          { paiementEffectue: true, montant: { $gt: 0 } },
          { acompteRecuAt: { $ne: null }, montantAcompte: { $gt: 0 } },
        ],
      }).select(
        "montant montantAcompte acompteRecuAt paiementEffectue dateDebutMission dateFinMission joursIntervention"
      ),
    ]);

    const sumRevenue = (list) =>
      list.reduce((acc, apt) => acc + (getAppointmentAmount(apt) || 0), 0);

    const mobileQuoteRevenueDate = (q) => {
      if (Array.isArray(q.joursIntervention) && q.joursIntervention.length) {
        return q.joursIntervention[q.joursIntervention.length - 1];
      }
      return q.dateFinMission || q.dateDebutMission || null;
    };

    const inRange = (date, start, end) => {
      if (!date) return false;
      const t = new Date(date).getTime();
      return t >= start.getTime() && t <= end.getTime();
    };

    const mobileFinalAmount = (q) => {
      const total = q.montant || 0;
      if (!q.paiementEffectue || total <= 0) return 0;
      const acompte =
        q.acompteRecuAt && q.montantAcompte > 0 ? q.montantAcompte : 0;
      return Math.max(0, total - acompte);
    };

    const sumMobileInRange = (start, end) =>
      mobileQuotesPaid.reduce((acc, q) => {
        let sum = 0;
        if (
          q.acompteRecuAt &&
          q.montantAcompte > 0 &&
          inRange(q.acompteRecuAt, start, end)
        ) {
          sum += q.montantAcompte;
        }
        const finalAmt = mobileFinalAmount(q);
        if (finalAmt > 0 && inRange(mobileQuoteRevenueDate(q), start, end)) {
          sum += finalAmt;
        }
        return acc + sum;
      }, 0);

    const massageWeekRevenue = sumRevenue(massageWeek);
    const massageMonthRevenue = sumRevenue(massageMonth);
    const giftCardsWeekRevenue = sumRevenue(giftCardsWeek);
    const giftCardsMonthRevenue = sumRevenue(giftCardsMonth);
    const mobileWeekRevenue = sumMobileInRange(startOfWeek, endOfWeek);
    const mobileMonthRevenue = sumMobileInRange(startOfMonth, endOfMonth);

    res.json({
      success: true,
      data: {
        // Compatibilité avec l'UI existante
        week: massageWeekRevenue + giftCardsWeekRevenue + mobileWeekRevenue,
        month: massageMonthRevenue + giftCardsMonthRevenue + mobileMonthRevenue,
        // Détail par catégorie
        massageWeek: massageWeekRevenue,
        massageMonth: massageMonthRevenue,
        giftCardsWeek: giftCardsWeekRevenue,
        giftCardsMonth: giftCardsMonthRevenue,
        mobileWeek: mobileWeekRevenue,
        mobileMonth: mobileMonthRevenue,
        totalWeek:
          massageWeekRevenue + giftCardsWeekRevenue + mobileWeekRevenue,
        totalMonth:
          massageMonthRevenue + giftCardsMonthRevenue + mobileMonthRevenue,
        weekStart: startOfWeek.toISOString().slice(0, 10),
        weekEnd: endOfWeek.toISOString().slice(0, 10),
        monthLabel: `${year}-${String(month + 1).padStart(2, "0")}`,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors du calcul du chiffre d'affaires",
      error: error.message,
    });
  }
});

// GET - Récupérer les horaires disponibles pour une date
router.get("/available/:date", async (req, res) => {
  try {
    const { date } = req.params;
    const excludeId = req.query.excludeId || null;
    const allTimes = ALL_SLOT_TIMES;

    const isPublic = req.query.public === "1";
    const blockInfo = await Closure.getBlockInfoForDate(date);
    const closureBlocked = new Set(blockInfo.blocked);

    if (isPublic) {
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      const openSlots = await OpenDay.getPublicCandidateSlots(date, todayStr);
      if (!openSlots || openSlots.length === 0) {
        return res.json({
          success: true,
          data: {
            date,
            availableTimes: [],
            reservedTimes: [],
            reservedAppointments: [],
            isClosed: true,
            isNotOpened: true,
            isHeadSpaMobile: false,
            closureBlockedTimes: [...allTimes],
          },
        });
      }
      allTimes.forEach((t) => {
        if (!openSlots.includes(t)) closureBlocked.add(t);
      });
    }

    const closureBlockedTimes = [...closureBlocked];
    const timesAfterClosures = allTimes.filter((t) => !closureBlocked.has(t));

    if (timesAfterClosures.length === 0) {
      return res.json({
        success: true,
        data: {
          date,
          availableTimes: [],
          reservedTimes: [],
          reservedAppointments: [],
          isClosed: true,
          isNotOpened: isPublic,
          isHeadSpaMobile: blockInfo.isHeadSpaMobileDay === true,
          closureBlockedTimes,
        },
      });
    }

    const { start: startOfDay, end: endOfDay } = getUtcDayRange(date);

    const query = {
      date: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
      status: { $in: ["pending", "confirmed", "completed"] },
    };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const reservedAppointments = await Appointment.find(query).select(
      "_id heure service",
    );

    const reservedTimes = reservedAppointments.map((apt) => apt.heure);
    const availableTimes = timesAfterClosures.filter(
      (time) => !reservedTimes.includes(time),
    );

    res.json({
      success: true,
      data: {
        date: date,
        availableTimes: availableTimes,
        reservedTimes: reservedTimes,
        reservedAppointments: reservedAppointments,
        isClosed: false,
        isNotOpened: false,
        isHeadSpaMobile: false,
        closureBlockedTimes,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération des horaires disponibles",
      error: error.message,
    });
  }
});

// POST - Créer un nouveau rendez-vous
router.post("/", async (req, res) => {
  try {
    const {
      nom,
      prenom,
      email,
      telephone,
      service,
      date,
      heure,
      message,
      carteCadeaux: carteCadeauxRaw,
      remisePourcent: remisePourcentRaw,
    } = req.body;
    const carteCadeaux =
      carteCadeauxRaw === true ||
      carteCadeauxRaw === "true" ||
      carteCadeauxRaw === 1 ||
      carteCadeauxRaw === "1";

    // Vérifier que tous les champs requis sont présents
    if (!nom || !prenom || !email || !telephone || !service) {
      return res.status(400).json({
        success: false,
        message:
          "Les champs nom, prénom, email, téléphone et service sont requis",
      });
    }

    // Si ce n'est pas une carte cadeaux, date et heure sont requis
    if (!carteCadeaux && (!date || !heure)) {
      return res.status(400).json({
        success: false,
        message: "La date et l'heure sont requises pour un rendez-vous",
      });
    }

    if (!carteCadeaux && date) {
      const isStaffBooking = Boolean(getUserFromOptionalToken(req));
      if (!isStaffBooking) {
        const today = new Date();
        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
        const openSlots = await OpenDay.getPublicCandidateSlots(date, todayStr);
        if (!openSlots || !openSlots.includes(heure)) {
          return res.status(400).json({
            success: false,
            message:
              "Ce créneau n'est pas ouvert à la réservation. Veuillez choisir une autre date.",
          });
        }
      }

      const slotBlocked = await Closure.getBlockedSlotTimesForDate(date);
      if (slotBlocked.has(heure)) {
        return res.status(400).json({
          success: false,
          message:
            "Ce créneau n'est pas disponible. Veuillez choisir un autre horaire ou une autre date.",
        });
      }

      // Vérifier si le créneau est disponible
      const isAvailable = await Appointment.isTimeSlotAvailable(date, heure, service);
      if (!isAvailable) {
        return res.status(409).json({
          success: false,
          message: "Ce créneau n'est plus disponible",
        });
      }
    }

    // Créer le rendez-vous/carte cadeaux
    const catalog = getCatalogPrice(service);
    const quote = await quoteService(service, { giftCard: carteCadeaux });
    let montant = quote.price ?? catalog;
    let promotionId = quote.promotionId || null;
    let remisePourcent =
      quote.discountType === "percent" &&
      quote.price != null &&
      quote.catalog != null &&
      quote.price < quote.catalog
        ? quote.discountValue
        : null;

    if (carteCadeaux && getUserFromOptionalToken(req)) {
      const pct = Number(remisePourcentRaw);
      if (Number.isFinite(pct) && pct > 0 && pct <= 100) {
        remisePourcent = Math.round(pct);
        montant =
          catalog != null
            ? Math.max(0, Math.round(catalog * (1 - remisePourcent / 100)))
            : null;
        promotionId = null;
      }
    }

    const appointmentData = {
      nom,
      prenom,
      email,
      telephone,
      service,
      message: message || "",
      status: "pending",
      carteCadeaux,
      montant,
      montantCatalogue: catalog,
      promotionId,
      remisePourcent,
    };

    // Ajouter date et heure seulement si ce n'est pas une carte cadeaux
    if (!carteCadeaux) {
      appointmentData.date = normalizeDateForStorage(date);
      appointmentData.heure = heure;
    }

    const appointment = new Appointment(appointmentData);
    const savedAppointment = await appointment.save();

    // Envoyer les emails appropriés
    if (carteCadeaux) {
      // Envoyer l'email avec le RIB (sans PDF)
      sendGiftCardRequestEmail(savedAppointment).catch((error) => {
        console.error(
          "Erreur lors de l'envoi de l'email de demande de carte cadeau (non bloquant):",
          error
        );
      });

      // Envoyer une notification au propriétaire du salon
      sendAppointmentNotification(savedAppointment).catch((error) => {
        console.error(
          "Erreur lors de l'envoi de l'email de notification (non bloquant):",
          error
        );
      });
    } else {
      // Envoyer un email de confirmation au client
      sendClientConfirmationEmail(savedAppointment).catch((error) => {
        console.error(
          "Erreur lors de l'envoi de l'email de confirmation (non bloquant):",
          error
        );
      });

      // Envoyer une notification au propriétaire du salon
      sendAppointmentNotification(savedAppointment).catch((error) => {
        console.error(
          "Erreur lors de l'envoi de l'email de notification (non bloquant):",
          error
        );
      });
    }

    res.status(201).json({
      success: true,
      message: carteCadeaux
        ? "Demande de carte cadeaux créée avec succès"
        : "Rendez-vous créé avec succès",
      data: savedAppointment,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Données invalides",
        error: error.message,
      });
    }
    res.status(500).json({
      success: false,
      message: "Erreur lors de la création",
      error: error.message,
    });
  }
});

// GET - Récupérer un rendez-vous par ID
router.get("/:id([0-9a-fA-F]{24})", async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id).select(
      "-__v"
    );
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Rendez-vous non trouvé",
      });
    }
    res.json({ success: true, data: appointment });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération du rendez-vous",
      error: error.message,
    });
  }
});

// PATCH - Mettre à jour le statut d'un rendez-vous
router.patch("/:id/status", authenticateToken, async (req, res) => {
  try {
    const { status } = req.body;
    if (
      !["pending", "confirmed", "cancelled", "completed", "no_show"].includes(
        status,
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Statut invalide",
      });
    }

    const existing = await Appointment.findById(req.params.id).select("-__v");
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Rendez-vous non trouvé",
      });
    }

    const restoringFromNoShow =
      existing.status === "no_show" &&
      (status === "pending" || status === "confirmed" || status === "completed");
    if (
      restoringFromNoShow &&
      existing.date &&
      existing.heure &&
      !existing.carteCadeaux
    ) {
      const dateStr = new Date(existing.date).toISOString().split("T")[0];
      const isAvailable = await Appointment.isTimeSlotAvailable(
        dateStr,
        existing.heure,
        existing.service,
        existing._id,
      );
      if (!isAvailable) {
        return res.status(409).json({
          success: false,
          message:
            "Ce créneau est déjà pris. Impossible de retirer l’indication « non honoré ».",
        });
      }
    }

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    ).select("-__v");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Rendez-vous non trouvé",
      });
    }

    res.json({
      success: true,
      message: "Statut mis à jour avec succès",
      data: appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de la mise à jour",
      error: error.message,
    });
  }
});

// PATCH - Reprogrammer un rendez-vous (date/heure, protégé) + email client
router.patch("/:id/reschedule", authenticateToken, async (req, res) => {
  try {
    const { date, heure } = req.body;
    if (!date || !heure) {
      return res.status(400).json({
        success: false,
        message: "La date et l'heure sont requises",
      });
    }

    const appointment = await Appointment.findById(req.params.id).select("-__v");
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Rendez-vous non trouvé",
      });
    }
    if (appointment.carteCadeaux) {
      return res.status(400).json({
        success: false,
        message: "Impossible de reprogrammer une carte cadeau",
      });
    }
    if (appointment.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Impossible de reprogrammer un rendez-vous annulé",
      });
    }
    if (appointment.status === "completed") {
      return res.status(400).json({
        success: false,
        message: "Impossible de reprogrammer un rendez-vous déjà effectué",
      });
    }
    if (appointment.status === "no_show") {
      return res.status(400).json({
        success: false,
        message: "Impossible de reprogrammer un rendez-vous non honoré",
      });
    }

    const currentDate = appointment.date
      ? new Date(appointment.date).toISOString().split("T")[0]
      : null;
    if (currentDate === date && appointment.heure === heure) {
      return res.json({
        success: true,
        message: "Aucune modification",
        data: appointment,
        emailSent: false,
      });
    }

    const isAvailable = await Appointment.isTimeSlotAvailable(
      date,
      heure,
      appointment.service,
      appointment._id,
    );
    if (!isAvailable) {
      return res.status(409).json({
        success: false,
        message:
          "Ce créneau n'est pas disponible (chevauchement avec un autre rendez-vous ou congé)",
      });
    }

    const previous = {
      date: appointment.date,
      heure: appointment.heure,
    };

    appointment.date = normalizeDateForStorage(date);
    appointment.heure = heure;
    const saved = await appointment.save();

    let emailSent = false;
    try {
      emailSent = await sendRescheduleEmail(saved, previous);
    } catch (emailError) {
      console.error("Email reprogrammation:", emailError.message);
    }

    res.json({
      success: true,
      message: emailSent
        ? "Rendez-vous reprogrammé — email envoyé à la cliente"
        : "Rendez-vous reprogrammé (email non envoyé)",
      data: saved,
      emailSent,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de la reprogrammation",
      error: error.message,
    });
  }
});

// PATCH - Note interne sur un rendez-vous (protégé)
router.patch("/:id/notes", authenticateToken, async (req, res) => {
  try {
    const notes =
      req.body.notes === undefined || req.body.notes === null
        ? ""
        : String(req.body.notes).trim().slice(0, 2000);

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { notes },
      { new: true, runValidators: true },
    ).select("-__v");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Rendez-vous non trouvé",
      });
    }

    res.json({
      success: true,
      message: "Note enregistrée",
      data: appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'enregistrement de la note",
      error: error.message,
    });
  }
});

// PATCH - Mettre à jour le paiement : moyen (espèces/chèque) et/ou paiement effectué (protégé)
router.patch("/:id/paiement", authenticateToken, async (req, res) => {
  try {
    const { paiementEffectue, moyenPaiement, codeCarteCadeau } = req.body;
    const update = {};

    if (moyenPaiement !== undefined) {
      if (moyenPaiement === null || moyenPaiement === "") {
        update.moyenPaiement = null;
        update.paiementEffectue = false;
      } else if (
        ["especes", "cheque", "virement", "carte_cadeaux"].includes(
          moyenPaiement
        )
      ) {
        update.moyenPaiement = moyenPaiement;
        update.paiementEffectue = true;
      } else {
        return res.status(400).json({
          success: false,
          message:
            "moyenPaiement doit être 'especes', 'cheque', 'virement', 'carte_cadeaux' ou vide",
        });
      }
    }

    if (paiementEffectue !== undefined) {
      let paiementEffectueBool = paiementEffectue;
      if (typeof paiementEffectue === "string") {
        paiementEffectueBool = paiementEffectue === "true";
      } else if (typeof paiementEffectue === "number") {
        paiementEffectueBool = paiementEffectue === 1;
      } else if (typeof paiementEffectue !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Le champ paiementEffectue doit être un booléen",
        });
      }
      update.paiementEffectue = paiementEffectueBool;
      if (!paiementEffectueBool) update.moyenPaiement = null;
    }

    if (codeCarteCadeau !== undefined) {
      if (codeCarteCadeau === null || codeCarteCadeau === "") {
        update.codeCarteCadeau = null;
      } else if (typeof codeCarteCadeau === "string") {
        update.codeCarteCadeau = normalizeGiftCardCode(codeCarteCadeau);
      } else {
        return res.status(400).json({
          success: false,
          message: "Le code de carte cadeau doit être une chaîne de caractères",
        });
      }
    }

    const currentAppointment = await Appointment.findById(req.params.id).select(
      "-__v",
    );
    if (!currentAppointment) {
      return res.status(404).json({
        success: false,
        message: "Rendez-vous non trouvé",
      });
    }

    if (
      !currentAppointment.carteCadeaux &&
      ((update.moyenPaiement !== undefined &&
        update.moyenPaiement !== "carte_cadeaux") ||
        update.paiementEffectue === false)
    ) {
      update.codeCarteCadeau = null;
    }

    const previousCode = normalizeGiftCardCode(currentAppointment.codeCarteCadeau);
    const nextPaymentMethod =
      update.moyenPaiement !== undefined
        ? update.moyenPaiement
        : currentAppointment.moyenPaiement;
    const nextCode =
      update.codeCarteCadeau !== undefined
        ? update.codeCarteCadeau
        : currentAppointment.codeCarteCadeau;
    const paymentIsGiftCard =
      nextPaymentMethod === "carte_cadeaux" && !currentAppointment.carteCadeaux;
    const codeToMatch = normalizeGiftCardCode(nextCode);

    if (paymentIsGiftCard && codeToMatch) {
      const giftCard = await findGiftCardByCode(
        codeToMatch,
        currentAppointment._id,
      );
      if (!giftCard) {
        return res.status(400).json({
          success: false,
          message:
            "Aucune carte cadeau ne correspond à ce code. Vérifie le numéro.",
        });
      }
      const alreadyLinkedToThisAppointment =
        previousCode && previousCode === codeToMatch;
      if (giftCard.carteCadeauUtilisee && !alreadyLinkedToThisAppointment) {
        return res.status(400).json({
          success: false,
          message:
            "Cette carte cadeau a déjà été utilisée. Elle ne peut pas être réutilisée.",
        });
      }
    }

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true },
    ).select("-__v");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Rendez-vous non trouvé",
      });
    }

    let giftCardMarked = null;
    const savedPaymentIsGiftCard =
      appointment.moyenPaiement === "carte_cadeaux" && !appointment.carteCadeaux;
    const savedCode = normalizeGiftCardCode(appointment.codeCarteCadeau);

    if (previousCode && previousCode !== savedCode) {
      await releaseGiftCardIfUnused(previousCode, appointment._id);
    }
    if (!savedPaymentIsGiftCard && previousCode) {
      await releaseGiftCardIfUnused(previousCode, appointment._id);
    }

    if (savedPaymentIsGiftCard && savedCode) {
      const giftCard = await findGiftCardByCode(savedCode, appointment._id);
      if (giftCard && !giftCard.carteCadeauUtilisee) {
        giftCard.carteCadeauUtilisee = true;
        await giftCard.save();
      }
      if (giftCard) giftCardMarked = giftCard.codeCarteCadeau;
    }

    res.json({
      success: true,
      message: giftCardMarked
        ? `Paiement mis à jour — carte ${giftCardMarked} marquée comme utilisée`
        : "Paiement mis à jour",
      data: appointment,
      giftCardMarked: !!giftCardMarked,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de la mise à jour du paiement",
      error: error.message,
    });
  }
});

// POST - Envoyer la carte cadeau au client (protégé)
router.post(
  "/:id/envoyer-carte-cadeau",
  authenticateToken,
  async (req, res) => {
    try {
      const appointment = await Appointment.findById(req.params.id);

      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: "Rendez-vous non trouvé",
        });
      }

      if (!appointment.carteCadeaux) {
        return res.status(400).json({
          success: false,
          message: "Ce rendez-vous n'est pas une carte cadeau",
        });
      }

      if (!appointment.paiementEffectue) {
        return res.status(400).json({
          success: false,
          message:
            "Le paiement doit être effectué avant d'envoyer la carte cadeau",
        });
      }

      if (appointment.carteCadeauEnvoyee) {
        return res.status(400).json({
          success: false,
          message: "La carte cadeau a déjà été envoyée",
        });
      }

      // Générer le code de la carte cadeau s'il n'existe pas
      let cardCode = normalizeGiftCardCode(appointment.codeCarteCadeau);
      if (!cardCode) {
        cardCode = `CC-${Date.now().toString(36).toUpperCase()}-${Math.random()
          .toString(36)
          .substring(2, 6)
          .toUpperCase()}`;
      }
      appointment.codeCarteCadeau = cardCode;

      // Pièce jointe : PDF personnalisé (image + texte) ou PDF généré par défaut
      const customImage = getCustomGiftCardImage();
      let attachment;
      if (customImage) {
        const pdfBuffer = await generateGiftCardPDFFromImage(
          appointment,
          cardCode,
          customImage.buffer,
          customImage.width,
          customImage.height
        );
        attachment = {
          buffer: pdfBuffer,
          filename: `Carte_Cadeau_${cardCode}.pdf`,
          contentType: "application/pdf",
        };
      } else {
        const { buffer: pdfBuffer, code: generatedCode } =
          await generateGiftCardPDF(appointment, cardCode);
        const finalCode = normalizeGiftCardCode(generatedCode || cardCode);
        appointment.codeCarteCadeau = finalCode;
        attachment = {
          buffer: pdfBuffer,
          filename: `Carte_Cadeau_${finalCode}.pdf`,
          contentType: "application/pdf",
        };
      }
      const finalCode = appointment.codeCarteCadeau;

      // Envoyer l'email avec la carte cadeau (image ou PDF)
      await sendGiftCardEmail(appointment, attachment, finalCode);

      // Marquer la carte cadeau comme envoyée
      appointment.carteCadeauEnvoyee = true;
      appointment.dateEnvoiCarte = new Date();
      const updatedAppointment = await appointment.save();

      res.json({
        success: true,
        message: "Carte cadeau envoyée avec succès",
        data: updatedAppointment,
      });
    } catch (error) {
      console.error("Erreur lors de l'envoi de la carte cadeau:", error);
      res.status(500).json({
        success: false,
        message: "Erreur lors de l'envoi de la carte cadeau",
        error: error.message,
      });
    }
  }
);

// PATCH - Marquer une carte cadeau comme utilisée (protégé)
router.patch("/:id/carte-utilisee", authenticateToken, async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { carteCadeauUtilisee: true },
      { new: true, runValidators: true }
    ).select("-__v");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Rendez-vous non trouvé",
      });
    }

    if (!appointment.carteCadeaux) {
      return res.status(400).json({
        success: false,
        message: "Ce rendez-vous n'est pas une carte cadeau",
      });
    }

    res.json({
      success: true,
      message: "Carte cadeau marquée comme utilisée",
      data: appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de la mise à jour",
      error: error.message,
    });
  }
});

// DELETE - Supprimer un rendez-vous (protégé)
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Rendez-vous non trouvé",
      });
    }

    // Emails d'annulation uniquement pour les vrais rendez-vous (pas les cartes cadeaux)
    if (!appointment.carteCadeaux) {
      sendCancellationEmail(appointment).catch((error) => {
        console.error(
          "Erreur lors de l'envoi de l'email d'annulation (non bloquant):",
          error
        );
      });

      sendCancellationNotification(appointment).catch((error) => {
        console.error(
          "Erreur lors de l'envoi de la notification d'annulation (non bloquant):",
          error
        );
      });
    }

    await Appointment.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: appointment.carteCadeaux
        ? "Carte cadeau supprimée avec succès"
        : "Rendez-vous supprimé avec succès",
    });
  } catch (error) {
    console.error("Erreur lors de la suppression du rendez-vous:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la suppression du rendez-vous",
      error: error.message,
    });
  }
});

// GET - Cartes cadeaux disponibles (envoyées, non utilisées) pour l'agenda
router.get("/gift-cards/available", authenticateToken, async (req, res) => {
  try {
    await reconcileUsedGiftCards();
    const cards = await Appointment.find({
      carteCadeaux: true,
      carteCadeauEnvoyee: true,
      carteCadeauUtilisee: { $ne: true },
      codeCarteCadeau: { $exists: true, $nin: [null, ""] },
    })
      .sort({ dateEnvoiCarte: -1, createdAt: -1 })
      .select(
        "prenom nom email service codeCarteCadeau dateEnvoiCarte createdAt"
      );

    res.json({ success: true, data: cards });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération des cartes disponibles",
      error: error.message,
    });
  }
});

// GET - Cartes cadeaux expirant bientôt + archive des relances déjà envoyées
router.get("/gift-cards/expiring-soon", authenticateToken, async (req, res) => {
  try {
    await reconcileUsedGiftCards();
    const now = new Date();

    const giftCards = await Appointment.find({
      carteCadeaux: true,
      carteCadeauEnvoyee: true,
      carteCadeauUtilisee: { $ne: true },
    }).sort({ updatedAt: 1 });

    const enrichCard = (card) => {
      const cardSentDate =
        card.dateEnvoiCarte ||
        (card.carteCadeauEnvoyee ? card.updatedAt : null) ||
        card.createdAt;
      const expirationDate = new Date(cardSentDate);
      expirationDate.setMonth(expirationDate.getMonth() + 6);

      const daysUntilExpiration = Math.ceil(
        (expirationDate - now) / (1000 * 60 * 60 * 24)
      );

      return {
        ...card.toObject(),
        expirationDate,
        daysUntilExpiration,
      };
    };

    const isInExpiringWindow = (card) => {
      const cardSentDate =
        card.dateEnvoiCarte ||
        (card.carteCadeauEnvoyee ? card.updatedAt : null) ||
        card.createdAt;
      const expirationDate = new Date(cardSentDate);
      expirationDate.setMonth(expirationDate.getMonth() + 6);
      const threeMonthsAfterSent = new Date(cardSentDate);
      threeMonthsAfterSent.setMonth(threeMonthsAfterSent.getMonth() + 3);
      return now >= threeMonthsAfterSent && now <= expirationDate;
    };

    // À traiter : dans la fenêtre d'expiration, sans relance encore
    const pending = giftCards
      .filter((card) => !card.relanceEnvoyee && isInExpiringWindow(card))
      .map(enrichCard);

    // Archive : relance déjà envoyée, carte pas encore utilisée
    const reminded = giftCards
      .filter((card) => card.relanceEnvoyee === true)
      .map(enrichCard)
      .sort((a, b) => {
        const da = a.dateRelance ? new Date(a.dateRelance).getTime() : 0;
        const db = b.dateRelance ? new Date(b.dateRelance).getTime() : 0;
        return db - da;
      });

    res.json({
      success: true,
      data: pending,
      reminded,
    });
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des cartes expirant bientôt:",
      error
    );
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération",
      error: error.message,
    });
  }
});

// POST - Envoyer une relance pour une carte cadeau (protégé)
router.post("/:id/send-reminder", authenticateToken, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Carte cadeau non trouvée",
      });
    }

    if (!appointment.carteCadeaux || !appointment.carteCadeauEnvoyee) {
      return res.status(400).json({
        success: false,
        message: "Ce n'est pas une carte cadeau envoyée",
      });
    }

    // Envoyer l'email de relance
    await sendGiftCardReminderEmail(appointment);

    // Marquer la relance comme envoyée
    appointment.relanceEnvoyee = true;
    appointment.dateRelance = new Date();
    await appointment.save();

    res.json({
      success: true,
      message: "Email de relance envoyé avec succès",
      data: appointment,
    });
  } catch (error) {
    console.error("Erreur lors de l'envoi de la relance:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'envoi de la relance",
      error: error.message,
    });
  }
});

// POST - Envoyer un email de relance de test (protégé)
router.post(
  "/gift-cards/test-reminder",
  authenticateToken,
  async (req, res) => {
    try {
      // Créer un objet de test avec des données fictives
      const testAppointment = {
        prenom: "Test",
        nom: "Client",
        email: process.env.RECIPIENT_EMAIL || process.env.EMAIL_USER,
        service: "Head Spa Premium",
        codeCarteCadeau: "CC-TEST-1234",
        carteCadeauEnvoyee: true,
        dateEnvoiCarte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // Il y a 3 mois
        updatedAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
      };

      // Envoyer l'email de relance de test
      await sendGiftCardReminderEmail(testAppointment);

      res.json({
        success: true,
        message: "Email de relance de test envoyé avec succès",
        testEmail: testAppointment.email,
      });
    } catch (error) {
      console.error("Erreur lors de l'envoi de l'email de test:", error);
      res.status(500).json({
        success: false,
        message: "Erreur lors de l'envoi de l'email de test",
        error: error.message,
      });
    }
  }
);

// POST - Envoyer un email de suivi pour un rendez-vous (protégé)
router.post("/:id/send-followup", authenticateToken, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Rendez-vous non trouvé",
      });
    }

    if (appointment.carteCadeaux) {
      return res.status(400).json({
        success: false,
        message: "Ce n'est pas un rendez-vous",
      });
    }

    if (!appointment.date) {
      return res.status(400).json({
        success: false,
        message: "Ce rendez-vous n'a pas de date",
      });
    }

    if (
      appointment.status === "cancelled" ||
      appointment.status === "no_show"
    ) {
      return res.status(400).json({
        success: false,
        message: "Impossible d'envoyer un suivi pour un rendez-vous non honoré ou annulé",
      });
    }

    // Envoyer l'email de suivi
    await sendFollowUpEmail(appointment);

    // Marquer l'email de suivi comme envoyé
    appointment.suiviEmailEnvoye = true;
    appointment.dateSuiviEmail = new Date();
    await appointment.save();

    res.json({
      success: true,
      message: "Email de suivi envoyé avec succès",
      data: appointment,
    });
  } catch (error) {
    console.error("Erreur lors de l'envoi de l'email de suivi:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'envoi de l'email de suivi",
      error: error.message,
    });
  }
});

// POST - Envoyer un email de suivi de test (protégé)
router.post("/test-followup", authenticateToken, async (req, res) => {
  try {
    // Créer un objet de test avec des données fictives
    const testAppointment = {
      prenom: "Test",
      nom: "Client",
      email: process.env.RECIPIENT_EMAIL || process.env.EMAIL_USER,
      service: "Head Spa Premium",
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // Il y a 2 jours
      heure: "14:00",
      carteCadeaux: false,
    };

    // Envoyer l'email de suivi de test
    await sendFollowUpEmail(testAppointment);

    res.json({
      success: true,
      message: "Email de suivi de test envoyé avec succès",
      testEmail: testAppointment.email,
    });
  } catch (error) {
    console.error("Erreur lors de l'envoi de l'email de test:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'envoi de l'email de test",
      error: error.message,
    });
  }
});

export default router;
