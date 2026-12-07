export const formatDate = (date, { withYear = true } = {}) =>
  new Date(date).toLocaleDateString("de-DE", {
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
