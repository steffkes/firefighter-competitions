import { fetchCompetitions } from "./competitions.js";
import { durationSeconds } from "~/util.js";
import pg from "pg";

// every result of one person, each with its competition and year
export const fetchPersonalResults = async (event, name) => {
  const competitions = Object.fromEntries(
    (await fetchCompetitions(process.env.AIRTABLE_API_KEY)).map(
      (competition) => [competition.id, competition],
    ),
  );

  const client = new pg.Client({
    connectionString: useRuntimeConfig(event)["DB_DSN"],
  });
  await client.connect();
  let rows;
  try {
    ({ rows } = await client.query(
      `SELECT competition_id, duration, type, names, ranks
FROM results
WHERE $1 = ANY(names)`,
      [name],
    ));
  } finally {
    await client.end();
  }

  return rows
    .map((row) => ({ ...row, competition: competitions[row.competition_id] }))
    .filter(({ competition }) => competition?.date?.start)
    .map((row) => ({
      ...row,
      year: row.competition.date.start.substring(0, 4),
      seconds: durationSeconds(row.duration),
    }))
    .toSorted((a, b) =>
      a.competition.date.start.localeCompare(b.competition.date.start),
    );
};

// each edition of a competition is its own record, the same name in the
// same city makes it one series
export const seriesKey = ({ competition }) =>
  [competition.kind, competition.name, competition.location?.city].join("|");

// only results in the same series, of the same type and with the same team
// size can be compared: a solo run says nothing about a pair run
export const comparableKey = (row) =>
  [seriesKey(row), row.type, row.names.length].join("|");

const pick = ({ year, duration }) => ({ year, duration });

// how a result compares to the earlier comparable results of the same person
export const progressionOf = (row, rows) => {
  const key = comparableKey(row);
  const earlier = rows.filter(
    (other) =>
      other.seconds != null &&
      other.competition.date.start < row.competition.date.start &&
      comparableKey(other) == key,
  );
  if (row.seconds == null || !earlier.length) {
    return { previous: null, best: null, is_personal_best: false };
  }

  // the latest earlier edition, its fastest result when there are several
  const latestStart = earlier.at(-1).competition.date.start;
  const previous = earlier
    .filter((other) => other.competition.date.start == latestStart)
    .reduce((a, b) => (b.seconds < a.seconds ? b : a));
  const best = earlier.reduce((a, b) => (b.seconds < a.seconds ? b : a));

  // with several comparable results in one edition only the fastest counts
  const fastestOfEdition = rows.every(
    (other) =>
      other.competition_id != row.competition_id ||
      comparableKey(other) != key ||
      other.seconds == null ||
      other.seconds >= row.seconds,
  );

  return {
    previous: pick(previous),
    best: pick(best),
    is_personal_best: fastestOfEdition && row.seconds < best.seconds,
  };
};
