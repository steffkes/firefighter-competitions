import type { RouterConfig } from "@nuxt/schema";

export default {
  routes: (routes) => [
    {
      path: "/persoenlich/:name",
      redirect: ({ params }) => ({ name: "personal-calendar", params }),
    },
    {
      path: "/persoenlicher-kalender/:name",
      redirect: ({ params }) => ({ name: "personal-calendar", params }),
    },
    {
      path: "/persoenlich/:name/bestzeiten",
      redirect: ({ params }) => ({
        name: "personal-results",
        params: { ...params, year: new Date().getFullYear() },
      }),
    },
    {
      path: "/persoenliche-bestzeiten/:name/:year",
      redirect: ({ params }) => ({ name: "personal-results", params }),
    },
    {
      // the event pages started out under /ergebnisse/
      path: "/ergebnisse/:slug(\\d{6}-.+-rec\\w+)",
      redirect: ({ params, query, hash }) => ({
        path: "/events/" + params.slug,
        query,
        hash,
      }),
    },
    ...routes,
  ],
} satisfies RouterConfig;
