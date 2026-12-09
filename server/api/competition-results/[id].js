import pg from "pg";

// all results of one competition, read from the same `results` table as the
// personal results pages. category and age group come from their own columns
// once the data loader writes them; until then from the labels of the
// category / age_group ranks (a result without such a rank has none); the
// bib, where loaded, links a team member's own time to the team
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, "id");
  if (!/^rec\w+$/.test(id)) {
    throw createError({ statusCode: 400, statusMessage: "Bad Request" });
  }

  const client = new pg.Client({
    connectionString: useRuntimeConfig(event)["DB_DSN"],
  });
  await client.connect();
  let rows;
  try {
    const { rows: columns } = await client.query(
      `SELECT column_name FROM information_schema.columns
WHERE table_name = 'results' AND column_name IN ('category', 'age_group', 'bib')`,
    );
    const extra = columns.map(({ column_name }) => ", " + column_name).join("");
    ({ rows } = await client.query(
      `SELECT duration, type, names, ranks${extra}
FROM results
WHERE competition_id = $1`,
      [id],
    ));
  } finally {
    await client.end();
  }

  return rows.map(({ duration, type, names, ranks, ...columns }) => {
    const rank = Object.fromEntries((ranks || []).map((r) => [r.type, r]));
    return {
      duration,
      type,
      names: names || [],
      category: columns.category ?? rank.category?.label ?? null,
      age_group: columns.age_group ?? rank.age_group?.label ?? null,
      bib: columns.bib ?? null,
      rank: {
        total: rank.total?.rank ?? null,
        category: rank.category?.rank ?? null,
        age_group: rank.age_group?.rank ?? null,
      },
    };
  });
});
