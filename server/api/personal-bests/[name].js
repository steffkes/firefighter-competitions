import { defineEventHandler } from "h3"; // needed for test
import {
  comparableKey,
  fetchPersonalResults,
} from "../../utils/personal-results.js";

// one entry per series (and type and team size) with the best time and the
// fastest time of every year, oldest first
export default defineEventHandler(async (event) => {
  const requestedName = decodeURIComponent(
    getRouterParam(event, "name", { decode: false }),
  );

  const rows = (await fetchPersonalResults(event, requestedName)).filter(
    ({ seconds }) => seconds != null,
  );

  const series = {};
  for (const row of rows) {
    const key = comparableKey(row);
    series[key] ??= {
      // the latest edition names the series
      competition: row.competition,
      type: row.type,
      team_size: row.names.length,
      years: {},
    };
    series[key].competition = row.competition;
    const year = series[key].years[row.year];
    if (!year || row.seconds < year.seconds) {
      series[key].years[row.year] = row;
    }
  }

  const pick = ({ year, duration, competition_id }) => ({
    year,
    duration,
    competition_id,
  });

  return Object.values(series)
    .map(({ years, ...entry }) => {
      const perYear = Object.values(years);
      return {
        ...entry,
        best: pick(perYear.reduce((a, b) => (b.seconds < a.seconds ? b : a))),
        years: perYear.map(pick),
      };
    })
    .toSorted(
      (a, b) =>
        a.competition.name.localeCompare(b.competition.name, "de") ||
        a.team_size - b.team_size,
    );
});
