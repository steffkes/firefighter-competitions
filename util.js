export const formatDate = (date, { withYear = true } = {}) =>
  new Date(date).toLocaleDateString("de-DE", {
    weekday: "short",
    month: "2-digit",
    day: "2-digit",
    ...(withYear && { year: "2-digit" }),
  });

// "Christoph Groß" -> "christoph-gross"; used for URLs and ?highlight=
export const slugify = (text) =>
  (text || "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// the detail page of a competition: /ergebnisse/<yymmdd>-<city>-<airtable id>,
// the same shape as the result files in the data repository
export const competitionPath = (competition, highlight = null) => ({
  path:
    "/ergebnisse/" +
    competition.date.start.substring(2, 10).replace(/-/g, "") +
    "-" +
    (slugify(competition.location?.city) || "wettkampf") +
    "-" +
    competition.id,
  ...(highlight && { query: { highlight: slugify(highlight) } }),
});

// "00:06:16.1" -> 376.1 seconds; some sources write "00:07:51:0"
export const parseDuration = (duration) => {
  const match = /^(\d+):(\d+):(\d+)(?:[.:](\d+))?$/.exec(duration || "");
  if (!match) return null;
  const [, h, m, s, fraction = "0"] = match;
  return +h * 3600 + +m * 60 + +s + +("0." + fraction);
};

// 376.1 -> "6:16.1", 3725 -> "1:02:05.0"
export const formatSeconds = (seconds, { fraction = 1 } = {}) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = (seconds % 60)
    .toFixed(fraction)
    .padStart(fraction ? 3 + fraction : 2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

const durationPattern = /^(?:(\d+):)?(\d+):(\d+)(?:[.,](\d+))?$/;

// "00:07:10.3" → "7:10,3", "01:02:03.4" → "1:02:03,4"; anything else is
// shown as it comes
export const formatDuration = (duration) => {
  const match = String(duration ?? "")
    .trim()
    .match(durationPattern);
  if (!match) {
    return duration;
  }
  const [, hours, minutes, seconds, fraction] = match;
  const time = parseInt(hours || 0, 10)
    ? [parseInt(hours, 10), minutes.padStart(2, "0"), seconds].join(":")
    : [parseInt(minutes, 10), seconds].join(":");
  return fraction ? time + "," + fraction : time;
};

// machine readable form for <time datetime>, e.g. "PT7M10.3S"
export const isoDuration = (duration) => {
  const match = String(duration ?? "")
    .trim()
    .match(durationPattern);
  if (!match) {
    return null;
  }
  const [, hours, minutes, seconds, fraction] = match;
  return (
    "PT" +
    (parseInt(hours || 0, 10) ? parseInt(hours, 10) + "H" : "") +
    parseInt(minutes, 10) +
    "M" +
    parseInt(seconds, 10) +
    (fraction ? "." + fraction : "") +
    "S"
  );
};

// "00:07:10.3" → 430.3, null for anything that is not a time
export const durationSeconds = (duration) => {
  const match = String(duration ?? "")
    .trim()
    .match(durationPattern);
  if (!match) {
    return null;
  }
  const [, hours, minutes, seconds, fraction] = match;
  return (
    parseInt(hours || 0, 10) * 3600 +
    parseInt(minutes, 10) * 60 +
    parseFloat(seconds + "." + (fraction || 0))
  );
};

// difference in seconds with one decimal and a German comma: "−26,3 s",
// differences of a minute or more as "−1:02,4"
export const formatSecondsDiff = (diff) => {
  const tenths = Math.round(Math.abs(diff) * 10);
  const sign = diff < 0 ? "−" : "+";
  const minutes = Math.floor(tenths / 600);
  const seconds = ((tenths % 600) / 10).toFixed(1).replace(".", ",");
  return minutes
    ? sign + minutes + ":" + seconds.padStart(4, "0")
    : sign + seconds + " s";
};

export const flag = (countryCode) =>
  String(countryCode ?? "")
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt()));
