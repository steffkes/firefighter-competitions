<template>
  <div class="modal" :class="{ 'is-active': activeModal }">
    <div class="modal-background" @click="activeModal = false"></div>
    <div class="modal-content">
      <img src="/qr-code.svg" />
    </div>
    <button
      class="modal-close is-large"
      aria-label="close"
      @click="activeModal = false"
    ></button>
  </div>

  <div class="container">
    <div class="columns is-gapless mb-0">
      <div class="column page-list">
        <header class="px-4 pt-4 pb-4">
          <div class="page-header mb-1">
            <h1 class="title is-4 mb-0">Feuerwehr-Wettkämpfe</h1>
            <div class="page-header-links">
              <a
                href="//www.instagram.com/firefighter_competitions"
                class="button is-white px-2"
                aria-label="Instagram"
              >
                <img src="/instagram.svg" alt="" width="22" height="22" />
              </a>
              <a
                href="//whatsapp.com/channel/0029VbC7AG5CnA7orIZ6Xc0p"
                class="button is-white px-2"
                aria-label="WhatsApp-Kanal"
              >
                <img src="/whatsapp.svg" alt="" width="22" height="22" />
              </a>
              <button
                class="button is-white px-2 is-hidden-desktop"
                aria-label="QR-Code zeigen"
                @click="activeModal = true"
              >
                <img
                  src="/qr-code.svg"
                  alt=""
                  width="22"
                  height="22"
                  style="opacity: 0.3"
                />
              </button>
            </div>
          </div>
          <p class="subtitle is-6 has-text-grey">
            Alle Treppenläufe und Combat Challenges für Feuerwehrleute, in
            Deutschland und darüber hinaus.
          </p>
          <div v-if="holidaysAvailable" class="holiday-state mt-3">
            <label class="holiday-toggle">
              <span class="holiday-toggle-box">
                <input
                  type="checkbox"
                  :checked="holidaysEnabled"
                  @change="chooseHolidays({ enabled: $event.target.checked })"
                />
              </span>
              Schulferien anzeigen
            </label>
            <div v-if="holidaysEnabled" class="select is-small">
              <select
                :value="holidayState"
                aria-label="Bundesland"
                @change="chooseHolidays({ state: $event.target.value })"
              >
                <option value="" disabled>Bundesland wählen</option>
                <option
                  v-for="state in states"
                  :key="state.code"
                  :value="state.code"
                >
                  {{ state.name }}
                </option>
              </select>
            </div>
          </div>
        </header>

        <div class="filter-bar px-4">
          <div class="tabs mb-0">
            <ul>
              <li
                v-for="option in kindOptions"
                :key="option.key"
                :class="{ 'is-active': kindFilter == option.key }"
              >
                <a
                  :href="'#' + option.key"
                  @click.prevent="kindFilter = option.key"
                  ><span class="is-hidden-mobile">{{ option.label }}</span
                  ><span class="is-hidden-tablet">{{
                    option.shortLabel || option.label
                  }}</span></a
                >
              </li>
            </ul>
          </div>
          <button
            class="button is-white is-hidden-tablet"
            aria-label="Karte"
            @click="showMap = true"
          >
            <span class="icon">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z" />
                <path d="M9 4v14M15 6v14" />
              </svg>
            </span>
          </button>
        </div>

        <div class="px-4 pt-4">
          <div v-if="competitionsError" class="notification is-danger is-light">
            <p class="has-text-weight-bold">
              Die Wettkampftermine können gerade nicht geladen werden.
            </p>
            <p>
              Bitte versuche es später noch einmal. Wenn das Problem bleibt,
              melde dich gerne (Kontakt ganz unten).
            </p>
          </div>

          <article
            v-if="upcomingRegistrations.length"
            class="message is-warning mb-5"
          >
            <div class="message-header">
              <p>Anmeldung öffnet bald</p>
            </div>
            <div class="message-body px-3 py-2">
              <p class="is-size-7 mb-1">
                Das Datum links zeigt, wann die Anmeldung öffnet.
              </p>
              <table class="table is-fullwidth mb-0 soon-table">
                <tbody>
                  <tr
                    v-for="competition in upcomingRegistrations"
                    :key="competition.id"
                  >
                    <td class="date-cell">
                      <FormattedDate
                        :date="competition.date.registration_opens"
                        :with-year="false"
                      />
                    </td>
                    <td>
                      <CompetitionName :competition="competition" />
                      <CompetitionStatus
                        :competition="competition"
                        with-date
                        :with-opening="false"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>

          <div v-if="!competitionsError" ref="listEl" class="holiday-list">
            <div
              v-for="band in holidayBands"
              :key="band.key"
              class="holiday-band"
              :style="{ top: band.top + 'px', height: band.height + 'px' }"
              :title="band.label"
            >
              <span>{{ band.label }}</span>
            </div>
            <section v-for="group in months" :key="group.key" class="mb-4">
              <h2 class="title is-5 mb-2">
                {{ group.month }}
                <span class="has-text-grey-light">{{ group.year }}</span>
              </h2>
              <table class="table is-fullwidth is-striped is-hoverable mb-0">
                <tbody>
                  <CompetitionRow
                    v-for="competition in group.competitions"
                    :key="competition.id"
                    :competition="competition"
                  />
                </tbody>
              </table>
            </section>

            <p v-if="!months.length" class="has-text-grey py-5">
              Mit dieser Auswahl gibt es keine Wettkämpfe.
            </p>
          </div>

          <p v-if="lastUpdated" class="is-size-7 has-text-grey mt-4">
            Zuletzt aktualisiert:
            <time :datetime="fetchedAt">{{ lastUpdated }}</time>
          </p>
        </div>

        <footer class="footer p-0 kontakt-footer mt-5 mx-4">
          <section class="section px-0 pt-5 pb-0">
            <p>
              Hast du Fragen zum Kalender oder weißt von Wettkämpfen, die hier
              noch fehlen?
            </p>
            <p class="mt-4">
              <strong>Stefan Matheis</strong><br />
              <a :href="'mailto:' + mailAddress" class="kontakt"
                ><span>✉️</span
                ><span
                  ><span class="nowrap">{{ mailLocal }}@</span><wbr /><span
                    class="nowrap"
                    >{{ mailDomain }}</span
                  ></span
                ></a
              ><br />
              <a href="tel:004916097048114" class="kontakt"
                ><span>📞</span><span>+49 160 970 48 114</span></a
              >
            </p>
          </section>

          <p class="has-text-right imprint">
            <a :href="IMPRINT" class="has-text-grey-light">Impressum</a>
          </p>
        </footer>

        <div class="has-background-black">
          <a
            href="https://www.gelungen.es"
            class="is-block py-5 px-4 has-text-white-bis"
          >
            Dieser Kalender ist ein Angebot von <strong>gelungen.es</strong>
          </a>
        </div>
      </div>

      <div class="column is-hidden-mobile page-map">
        <CompetitionMap :competitions="filteredCompetitions" />
      </div>
    </div>
  </div>

  <div v-if="showMap" class="modal is-active">
    <div class="modal-card map-card">
      <header class="modal-card-head py-3 px-4">
        <p class="modal-card-title is-size-5">Karte · {{ kindLabel }}</p>
        <button
          class="delete is-medium"
          aria-label="Zur Liste"
          @click="showMap = false"
        ></button>
      </header>
      <section class="modal-card-body p-0">
        <CompetitionMap :competitions="filteredCompetitions" />
      </section>
    </div>
  </div>
</template>

<style scoped>
/* room on the left for the school holiday bands, beside the whole view
   (beats Bulma's `.columns.is-gapless > .column { padding: 0 !important }`) */
.columns.is-gapless > .page-list {
  padding-left: 1.5rem !important;
}
.holiday-state {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  /* as tall as the dropdown, so the tabs don't move when it appears */
  min-height: 1.875rem;
}
.holiday-toggle {
  position: relative;
  cursor: pointer;
}
/* the checkbox hangs in the left column, where the holiday bands are, so
   the text lines up with the title, the tabs and the list */
.holiday-toggle-box {
  position: absolute;
  top: 0;
  bottom: 0;
  left: -1.5rem;
  width: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
}
.holiday-toggle-box input {
  margin: 0;
  cursor: pointer;
}
.holiday-list {
  position: relative;
}
.holiday-band {
  position: absolute;
  left: -1.5rem;
  width: 1.25rem;
  /* hatched, so it stands apart from the striped competition rows */
  background: repeating-linear-gradient(135deg, #f0f0f0 0 4px, #e4e4e4 4px 8px);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  pointer-events: none;
}
.holiday-band span {
  /* reads bottom to top, starting at the band's lower end; a label longer
     than its band runs past the top */
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  white-space: nowrap;
  color: #6b6b6b;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 0.4rem 0;
  flex-shrink: 0;
}
.page-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.page-header .title {
  flex: 1;
  min-width: 0;
}
.page-header-links {
  display: flex;
  flex-shrink: 0;
}
.soon-link {
  text-decoration: none;
}
.filter-bar {
  position: sticky;
  top: 0;
  z-index: 5;
  background: #fff;
  display: flex;
  align-items: flex-end;
  gap: 0.25rem;
}
.filter-bar .tabs {
  flex: 1;
}
.filter-bar .button {
  margin-bottom: 0.25rem;
}
.kontakt-footer {
  background: transparent;
}
.imprint {
  padding: 1.5rem 0 0.25rem;
}
.kontakt {
  display: inline-flex;
  gap: 0.4em;
}
.nowrap {
  white-space: nowrap;
}
.message-body .table {
  background: transparent;
}
.soon-table .date-cell {
  width: 8rem;
  white-space: nowrap;
  text-align: right;
}
.map-card {
  width: 100%;
  height: 100%;
  max-height: none;
  margin: 0;
}
.map-card .modal-card-head {
  border-radius: 0;
}
@media screen and (min-width: 769px) {
  .page-map {
    position: sticky;
    top: 0;
    height: 100vh;
  }
}
</style>

<script setup>
import { states } from "~/composables/useSchoolHolidays.js";

const kindOptions = [
  { key: "all", label: "Alle" },
  { key: "FSR", label: "Treppenläufe" },
  { key: "FCC", label: "Combat Challenges", shortLabel: "Challenges" },
];
const kindFilter = ref("all");
const kindLabel = computed(
  () => kindOptions.find(({ key }) => key == kindFilter.value).label,
);

const showMap = ref(false);
const activeModal = ref(false);

const today = () => new Date().toISOString().substring(0, 10);

const isPast = (competition) =>
  today() > new Date(competition.date.end).toISOString().substring(0, 10);

// when the data was last fetched from Airtable (not when this page rendered),
// taken from the Last-Modified header of the competitions response
const fetchedAt = useState("competitions-fetched-at", () => null);

const { data: competitions, error: competitionsError } = await useFetch(
  "/competitions.json",
  {
    onResponse({ response }) {
      const lastModified = response.headers.get("last-modified");
      fetchedAt.value = lastModified
        ? new Date(lastModified).toISOString()
        : null;
    },
  },
);

// a fixed time zone keeps server and browser output identical
// Das Impressum wird zentral bei Gelungenes gepflegt und gilt für alle Seiten.
const IMPRINT = "https://www.gelungen.es/impressum";

const mailAddress = "stefan@gelungen.es";
const [mailLocal, mailDomain] = mailAddress.split("@");

const lastUpdated = computed(() =>
  fetchedAt.value
    ? new Intl.DateTimeFormat("de-DE", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Berlin",
      }).format(new Date(fetchedAt.value)) + " Uhr"
    : null,
);

// ties are broken by name so server and browser render the same order;
// a comparator that never returns 0 lets each JS engine order ties its own
// way, which re-sorts the list during hydration
const compare = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
const compareBy = (a, b, key) =>
  compare(key(a), key(b)) || compare(a.name, b.name) || compare(a.kind, b.kind);

const filteredCompetitions = computed(() =>
  (competitions.value || [])
    .filter((competition) => !isPast(competition))
    .filter(({ kind }) => kindFilter.value == "all" || kind == kindFilter.value)
    .sort((a, b) => compareBy(a, b, (c) => c.date.start)),
);

const monthName = (date) =>
  new Date(date.substring(0, 10) + "T00:00:00Z").toLocaleDateString("de-DE", {
    month: "long",
    timeZone: "UTC",
  });

const months = computed(() => {
  const groups = [];
  for (const competition of filteredCompetitions.value) {
    const key = competition.date.start.substring(0, 7);
    let group = groups.find((group) => group.key == key);
    if (!group) {
      group = {
        key,
        month: monthName(competition.date.start),
        year: competition.date.start.substring(0, 4),
        competitions: [],
      };
      groups.push(group);
    }
    group.competitions.push(competition);
  }
  return groups;
});

const upcomingRegistrations = computed(() =>
  filteredCompetitions.value
    .filter(({ date: { registration_opens, is_canceled } }) => {
      if (!registration_opens || is_canceled) return false;
      const opens = new Date(registration_opens.substring(0, 10));
      const days = (opens - new Date(today())) / (1000 * 60 * 60 * 24);
      return days >= 0 && days < 7 * 4;
    })
    .sort((a, b) => compareBy(a, b, (c) => c.date.registration_opens)),
);

// school holidays: a band beside the competitions that fall into them
const {
  enabled: holidaysEnabled,
  state: holidayState,
  holidays,
  available: holidaysAvailable,
  init: initHolidays,
  choose: chooseHolidays,
} = useSchoolHolidays();

const dayMonth = (date) =>
  date.substring(8, 10) + "." + date.substring(5, 7) + ".";

// only holidays that at least one listed competition falls into
const holidayGroups = computed(() =>
  holidays.value
    .map((holiday) => ({
      ...holiday,
      ids: filteredCompetitions.value
        .filter(
          ({ date }) =>
            date.start.substring(0, 10) <= holiday.end &&
            date.end.substring(0, 10) >= holiday.start,
        )
        .map(({ id }) => id),
    }))
    .filter(({ ids }) => ids.length),
);

const listEl = ref(null);
const holidayBands = ref([]);

const measureHolidayBands = () => {
  const list = listEl.value;
  if (!list) return (holidayBands.value = []);
  const offset = list.getBoundingClientRect().top;
  holidayBands.value = holidayGroups.value
    .map((holiday) => {
      const rows = holiday.ids
        .map((id) => list.querySelector(`tr[id="${CSS.escape(id)}"]`))
        .filter(Boolean)
        .map((row) => row.getBoundingClientRect());
      if (!rows.length) return null;
      const top = Math.min(...rows.map(({ top }) => top)) - offset;
      const bottom = Math.max(...rows.map(({ bottom }) => bottom)) - offset;
      return {
        key: holiday.name + holiday.start,
        top,
        height: bottom - top,
        label: `${holiday.name} (${dayMonth(holiday.start)}–${dayMonth(holiday.end)})`,
      };
    })
    .filter(Boolean);
};

watch(holidayGroups, () => nextTick(measureHolidayBands));

let listObserver;
onMounted(() => {
  initHolidays();
  listObserver = new ResizeObserver(measureHolidayBands);
  watch(
    listEl,
    (list, previous) => {
      if (previous) listObserver.unobserve(previous);
      if (list) listObserver.observe(list);
    },
    { immediate: true },
  );
});
onBeforeUnmount(() => listObserver?.disconnect());

useHead({
  title: "Feuerwehr Wettkämpfe",
  meta: [
    {
      name: "description",
      content: "Alle Termine deutschlandweit & darüber hinaus.",
    },
    {
      property: "og:image",
      content:
        "https://firefighter-competitions.vercel.app/firefighter-competitions.jpg",
    },
  ],
});
</script>
