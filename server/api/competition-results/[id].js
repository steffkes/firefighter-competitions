import pg from "pg";

// all results of one competition, read from the same `results` table as the
// personal results pages. category and age group are not columns of their own:
// the data loader keeps them as the labels of the category / age_group ranks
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
    ({ rows } = await client.query(
      `SELECT duration, type, names, ranks
FROM results
WHERE competition_id = $1`,
      [id],
    ));
  } finally {
    await client.end();
  }

  return rows.map(({ duration, type, names, ranks }) => {
    const rank = Object.fromEntries((ranks || []).map((r) => [r.type, r]));
    return {
      duration,
      type,
      names: names || [],
      category: rank.category?.label ?? null,
      age_group: rank.age_group?.label ?? null,
      rank: {
        total: rank.total?.rank ?? null,
        category: rank.category?.rank ?? null,
        age_group: rank.age_group?.rank ?? null,
      },
    };
  });
});
