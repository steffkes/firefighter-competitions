import { defineEventHandler } from "h3"; // needed for test
import {
  fetchPersonalResults,
  progressionOf,
} from "../../../utils/personal-results.js";

export default defineEventHandler(async (event) => {
  const requestedName = decodeURIComponent(
    getRouterParam(event, "name", { decode: false }),
  );
  const requestedYear = getRouterParam(event, "year");

  const rows = await fetchPersonalResults(event, requestedName);

  // every year this person has results in, for the year navigation
  const years = [...new Set(rows.map(({ year }) => year))].sort();

  const results = rows
    .filter(({ year }) => year == requestedYear)
    .map((row) => ({
      competition_id: row.competition_id,
      duration: row.duration,
      type: row.type,
      names: row.names,
      ranks: row.ranks,
      progression: progressionOf(row, rows),
    }));

  return { years, results };
});
