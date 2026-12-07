import { defineEventHandler } from "h3"; // needed for test
import { fetchCompetitions } from "../../../utils/competitions.js";
import pg from "pg";

export default defineEventHandler(async (event) => {
  const requestedName = decodeURIComponent(
    getRouterParam(event, "name", { decode: false }),
  );
  const requestedYear = getRouterParam(event, "year");

  const competitions = Object.fromEntries(
    (await fetchCompetitions(process.env.AIRTABLE_API_KEY)).map(
      (competition) => [competition.id, competition],
    ),
  );

  const client = new pg.Client({
    connectionString: useRuntimeConfig(event)["DB_DSN"],
  });
  await client.connect();

  const result = await client.query(
    `SELECT competition_id, duration, type, names, ranks
FROM results
WHERE $1 = ANY(names)`,
    [requestedName],
  );
  await client.end();

  const yearOf = ({ competition_id }) =>
    competitions[competition_id]?.date?.start?.substring(0, 4);

  // every year this person has results in, for the year navigation
  const years = [...new Set(result.rows.map(yearOf).filter(Boolean))].sort();

  const results = result.rows
    .filter((row) => yearOf(row) == requestedYear)
    .toSorted((a, b) =>
      competitions[a.competition_id].date.start.localeCompare(
        competitions[b.competition_id].date.start,
      ),
    );

  return { years, results };
});
