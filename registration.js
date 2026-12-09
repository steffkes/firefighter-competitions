// below this many places left, an event counts as nearly full
export const FEW_SLOTS = 20;

const today = () => new Date().toISOString().substring(0, 10);

export const places = (amount) =>
  amount === 1 ? "1 Platz" : `${amount} Plätze`;

// what we know about an event's registration, null once it is over or
// canceled; kind is one of soon, open, few, closed
export const registrationStatus = (competition) => {
  const { date } = competition;
  if (date.is_canceled || date.end.substring(0, 10) < today()) return null;

  const opens = date.registration_opens?.substring(0, 10);
  const count = competition.participants?.count || null;

  if (opens && opens > today()) {
    return { kind: "soon", opens: date.registration_opens, count };
  }

  const slots = (competition.registration?.slots || []).map((slot) => ({
    ...slot,
    slots: Math.max(0, slot.slots),
  }));
  const left = slots.reduce((sum, slot) => sum + slot.slots, 0);
  const details =
    slots.length > 1
      ? slots
          .map(
            ({ label, slots }) =>
              `${label}: ${slots ? "noch " + places(slots) : "geschlossen"}`,
          )
          .join(" · ")
      : null;
  if (slots.length && !left) {
    return { kind: "closed", left, count, details };
  }
  if (left) {
    const kind = left <= FEW_SLOTS ? "few" : "open";
    return { kind, left, count, details };
  }
  if (opens) return { kind: "open", left: null, count, details };
  return null;
};

const MONTHS = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

const DAY = 24 * 60 * 60 * 1000;
// days are YYYY-MM-DD strings, counted in UTC like today()
const addDays = (day, days) =>
  new Date(Date.parse(day) + days * DAY).toISOString().substring(0, 10);
const daysBetween = (from, to) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY);

// "Anfang/Mitte/Ende <Monat>", with the year when it isn't this one
export const roughDate = (day) => {
  const [year, month, date] = day.split("-").map(Number);
  const part = date <= 10 ? "Anfang" : date <= 20 ? "Mitte" : "Ende";
  const suffix = String(year) === today().substring(0, 4) ? "" : ` ${year}`;
  return `${part} ${MONTHS[month - 1]}${suffix}`;
};

// how fast the free places of an open event go, null when we can't tell:
// fill is the share of places taken, week the change over the last seven
// days, series the free places per day and forecast when they run out
export const registrationTrend = (competition) => {
  const status = registrationStatus(competition);
  if (!status || !["open", "few"].includes(status.kind) || !(status.left > 0))
    return null;
  const { left } = status;
  const now = today();

  const teams = competition.registration?.teams || null;
  const fill = teams ? teams / (teams + left) : null;

  const history = (competition.registration?.history || []).filter(
    ({ day }) => day <= now,
  );

  const weekAgo = history.findLast(({ day }) => day <= addDays(now, -7));
  const week = weekAgo ? left - weekAgo.slots : null;

  // one value per day, the last known one carried forward, today's is live
  const series = [];
  if (history.length) {
    let index = 0;
    let value = history[0].slots;
    for (let day = history[0].day; day < now; day = addDays(day, 1)) {
      while (index < history.length && history[index].day <= day) {
        value = history[index++].slots;
      }
      series.push({ day, slots: value });
    }
    series.push({ day: now, slots: left });
  }

  // the pace of the last 30 days (or as far back as we know)
  let perDay = null;
  let forecast = null;
  const from =
    history.find(({ day }) => day >= addDays(now, -30)) || history[0];
  const span = from ? daysBetween(from.day, now) : 0;
  if (from && span >= 7 && from.slots > left) {
    perDay = (from.slots - left) / span;
    const soldOut = addDays(now, Math.ceil(left / perDay));
    if (soldOut < competition.date.start.substring(0, 10)) {
      forecast = { soldOut, label: roughDate(soldOut) };
    }
  }

  return { left, fill, week, series, perDay, forecast };
};

// green while there is plenty of room, through yellow to red when full
export const fillColor = (fill) =>
  fill == null
    ? "hsl(30, 90%, 38%)"
    : `hsl(${Math.round(140 * (1 - Math.min(1, Math.max(0, fill))))}, 70%, 45%)`;
