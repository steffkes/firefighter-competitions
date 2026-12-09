import pg from "pg";

// who has registered for a competition (the scraped participant lists) and,
// when the database has it, how many were registered on each day
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, "id");
  if (!/^rec\w+$/.test(id)) {
    throw createError({ statusCode: 400, statusMessage: "Bad Request" });
  }

  const client = new pg.Client({
    connectionString: useRuntimeConfig(event)["DB_DSN"],
  });
  await client.connect();
  try {
    const { rows: teams } = await client.query(
      `SELECT teams FROM participants WHERE competition_id = $1`,
      [id],
    );
    // participants_history is loaded by a newer data loader; optional
    let history = [];
    try {
      ({ rows: history } = await client.query(
        `SELECT day::text AS day, count
FROM participants_history
WHERE competition_id = $1
ORDER BY day`,
        [id],
      ));
    } catch (error) {
      console.warn("participants_history unavailable");
    }
    return {
      teams: teams
        .map(({ teams }) => (teams || []).filter(Boolean))
        .filter((names) => names.length)
        .sort((a, b) => a[0].localeCompare(b[0], "de")),
      history,
    };
  } finally {
    await client.end();
  }
});
