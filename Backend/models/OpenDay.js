import mongoose from "mongoose";
import {
  ALL_SLOT_TIMES,
  MORNING_SLOTS,
  AFTERNOON_SLOTS,
} from "../services/slotTimes.js";

const openDaySchema = new mongoose.Schema(
  {
    /** Jour ouvert à la réservation publique, format YYYY-MM-DD */
    date: {
      type: String,
      required: true,
      unique: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    timeScope: {
      type: String,
      enum: ["full", "morning", "afternoon", "custom"],
      default: "full",
    },
    openSlots: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true },
);

function slotsForScope(timeScope, openSlots = []) {
  if (timeScope === "morning") return [...MORNING_SLOTS];
  if (timeScope === "afternoon") return [...AFTERNOON_SLOTS];
  if (timeScope === "custom") {
    return ALL_SLOT_TIMES.filter((t) => openSlots.includes(t));
  }
  return [...ALL_SLOT_TIMES];
}

openDaySchema.pre("save", function (next) {
  if (this.timeScope !== "custom") {
    this.openSlots = [];
  } else {
    this.openSlots = ALL_SLOT_TIMES.filter((t) =>
      (this.openSlots || []).includes(t),
    );
  }
  next();
});

openDaySchema.statics.slotsForDoc = function (doc) {
  if (!doc) return [];
  return slotsForScope(doc.timeScope || "full", doc.openSlots || []);
};

openDaySchema.statics.getOpenSlotsForDate = async function (dateStr) {
  const doc = await this.findOne({ date: dateStr }).lean();
  if (!doc) return null;
  return this.slotsForDoc(doc);
};

openDaySchema.statics.hasUpcomingOpenDays = async function (fromDate) {
  return Boolean(await this.exists({ date: { $gte: fromDate } }));
};

/** Créneaux candidats à la réservation publique pour une date. */
openDaySchema.statics.getPublicCandidateSlots = async function (
  dateStr,
  fromDate,
) {
  const opened = await this.getOpenSlotsForDate(dateStr);
  if (opened && opened.length > 0) return opened;
  const restricted = await this.hasUpcomingOpenDays(fromDate);
  if (restricted) return [];
  return [...ALL_SLOT_TIMES];
};

const OpenDay = mongoose.model("OpenDay", openDaySchema);

export default OpenDay;
