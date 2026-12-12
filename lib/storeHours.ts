// Single source of truth for store hours. The visible hours text on
// /contact and in the footer, and the Restaurant schema's
// openingHoursSpecification, are all derived from STORE_HOURS below, so
// they can't drift apart. Times are 24-hour local time.
// Nathan's hours: Mon 12-6 PM, Tue closed, Wed-Sat 12-6 PM, Sun closed.

type Day = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";

export type StoreHoursEntry = {
  days: Day[];
  /** Short label used in the visible text, e.g. "Mon" or "Wed–Sat". */
  label: string;
  /** null = closed. */
  opens: string | null;
  closes: string | null;
  /** Hours as shown to visitors, e.g. "12–6 PM". */
  display: string;
};

export const STORE_HOURS: StoreHoursEntry[] = [
  { days: ["Monday"], label: "Mon", opens: "12:00", closes: "18:00", display: "12–6 PM" },
  { days: ["Tuesday"], label: "Tue", opens: null, closes: null, display: "Closed" },
  {
    days: ["Wednesday", "Thursday", "Friday", "Saturday"],
    label: "Wed–Sat",
    opens: "12:00",
    closes: "18:00",
    display: "12–6 PM",
  },
  { days: ["Sunday"], label: "Sun", opens: null, closes: null, display: "Closed" },
];

/** e.g. "Mon 12–6 PM, Tue Closed, Wed–Sat 12–6 PM, Sun Closed" */
export const storeHoursText = STORE_HOURS.map((h) => `${h.label} ${h.display}`).join(", ");

/** schema.org openingHoursSpecification; closed days are left out. */
export const openingHoursSpecification = STORE_HOURS.filter((h) => h.opens && h.closes).map((h) => ({
  "@type": "OpeningHoursSpecification",
  dayOfWeek: h.days.length === 1 ? h.days[0] : h.days,
  opens: h.opens,
  closes: h.closes,
}));
