import { fetchCompetitions } from "./competitions.js";
import ical from "ical-generator";
import { add, parseISO as parse } from "date-fns";
import { localDay } from "~/util.js";

export default async (variant, apiKey) => {
  const calendar = ical({
    name: "👨‍🚒 " + "Feuerwehr Wettkämpfe: " + variant.join(" & "),
    prodId: {
      company: "gelungen.es",
      product: "firefighter-competitions",
      language: "de",
    },
  });

  const competitions = (await fetchCompetitions(apiKey)).filter(({ kind }) =>
    variant.includes(kind),
  );
  for (const competition of competitions) {
    let status = "CONFIRMED";
    if (competition.date.is_draft) {
      status = "TENTATIVE";
    }
    if (competition.date.is_canceled) {
      status = "CANCELLED";
    }

    const event = {
      id: competition.id,
      url: competition.url,
      status,
      start: parse(competition.date.start),
      // competitions over multiple days need the end date adjusted by +1
      // otherwise the last days is skipped in calendars
      end: add(parse(competition.date.end), {
        days: competition.date.start < competition.date.end ? 1 : 0,
      }),
      allDay: true,
      summary: "👨‍🚒 " + competition.kind + ": " + competition.name,
      location: {
        title: [
          competition.location.city,
          new Intl.DisplayNames(["de"], { type: "region" }).of(
            competition.location.country_code,
          ),
        ]
          .filter(Boolean)
          .join(", "),
        geo: competition.location.coordinates
          ? {
              lat: competition.location.coordinates.lat,
              lon: competition.location.coordinates.lng,
            }
          : null,
      },
    };

    // reminder that registrations opens
    // Airtable stores it in UTC (midnight on 01.01. is "…-12-31T23:00:00.000Z"),
    // the all-day reminder belongs on the day in Germany
    const regOpenDate = parse(competition.date.registration_opens);
    if (regOpenDate instanceof Date && !isNaN(regOpenDate)) {
      // UTC midnight, ical-generator writes all-day dates from the UTC fields
      const regOpenDay = new Date(localDay(regOpenDate));
      calendar.createEvent({
        ...event,
        id: event.id + "~RO",
        start: regOpenDay,
        end: regOpenDay,
        summary: "⏰ " + competition.name,
        description: "Ameldung öffnet heute!",
      });
    }

    // the event itself
    calendar.createEvent(event);
  }

  return calendar.toString();
};
