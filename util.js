// dates are shown as they are in Germany, on the server (UTC) as well as in
// every browser, so server and browser render the same day
export const TIME_ZONE = "Europe/Berlin";

// the calendar day in Germany as "YYYY-MM-DD": Airtable stores date-times in
// UTC, so midnight on 01.01. arrives as "…-12-31T23:00:00.000Z"
export const localDay = (date = new Date()) =>
  new Date(date).toLocaleDateString("sv-SE", { timeZone: TIME_ZONE });

export const formatDate = (date, { withYear = true } = {}) =>
  new Date(date).toLocaleDateString("de-DE", {
    timeZone: TIME_ZONE,
    weekday: "short",
    month: "2-digit",
    day: "2-digit",
    ...(withYear && { year: "2-digit" }),
  });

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
