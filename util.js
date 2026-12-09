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
