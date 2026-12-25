# BEST Calendar

A public month calendar of BEST International events and application deadlines. When a call arrives on the BEST Zagreb international mailing list, its event and deadline show up on the site automatically.

## How it works

1. **Emails arrive** in Gmail from the BEST Zagreb international list (subject `[BEST International]`). Local `[BEST Active]` emails are not included.
2. **Every night at midnight, a Claude routine** reads the new international emails through the Gmail connector. It pulls out each event's dates, place, type and a short description, and saves them in `data/events.json`. The full instructions are in `.claude/skills/sync-events/SKILL.md`.
3. **The same routine then prices the trip** from Zagreb to each upcoming event abroad, for every day you could travel, and saves it in `data/flights.json` (see [Travel prices](#travel-prices)).
4. **GitHub Pages** republishes the site. `index.html` loads `data/events.json` and draws the month grid. An open page also reloads the data every 10 minutes.

| Path | What it is |
| --- | --- |
| `index.html`, `assets/` | The site: month grid, type filters, list of the selected day's events, event details |
| `data/events.json` | All events, in the shape described below |
| `data/sync-state.json` | Which emails have already been read, so none is processed twice, and when Gmail was last checked (the site shows it) |
| `data/flights.json` | The ways from Zagreb to each upcoming event and back, day by day; written by zagflights, never by hand |
| `scripts/validate-events.mjs` | Checks the data files; the routine runs it before every push |
| `.claude/skills/sync-events/` | The steps the nightly routine follows |
| `.github/workflows/prices.yml` | The earlier price job on GitHub, being replaced by the nightly routine |
| `designs/` | The first design round, with three layout options and sample data |

## Turning the site on

1. Merge this work into `main`.
2. In the repo on GitHub, go to **Settings → Pages**, choose **Deploy from a branch**, then select **main** and **/ (root)**, and save.
3. After a minute the site is live at `https://zkristo.github.io/best-calendar/`.

To try it locally, run `python3 -m http.server` in the repo folder and open http://localhost:8000. Opening `index.html` directly from disk won't work, because the browser blocks loading the data file.

## Fixing an event by hand

Edit `data/events.json` on GitHub using the pencil icon, then check it:

```sh
node scripts/validate-events.mjs --fix
```

The sync never re-adds an event from an email it has already read, so you can safely delete or correct any event.

## Event shape

```jsonc
{
  "id": "g-<gmailMessageId>-1",
  "title": "aRM 2026 – Region Peach",
  "tag": "meeting",            // meeting | course | competition | social | deadline | other
  "start": "2026-10-29",            // a plain date for all-day, or local time with offset "2026-10-13T23:00+02:00"
  "end": "2026-11-01",              // same formats, or null; for plain dates it is the last day (inclusive)
  "location": { "name": "Camping Golden Sunset", "city": "Patras, Greece" },  // or { "name": "Online" } or null
  "lbg": "Patras",                  // optional, the hosting LBG; the calendar's bars show it instead of the city
  "airports": ["ATH", "GPA"],       // optional, nearest airports for travel prices (events abroad only)
  "bus": "Ljubljana",               // optional, instead of airports: FlixBus city for events a bus ride away
  "url": "https://forms.gle/…",     // optional, the public application form only
  "description": "One or two sentences.",
  "fee": "€70",                     // optional, the participation fee as a short label ("€18/night", "free")
  "status": "confirmed",           // or "cancelled"
  "source": { "from": "BEST Zagreb International list", "subject": "…", "receivedAt": "2026-10-12T09:05+02:00", "messageId": "…" }
}
```

The site and this repo are public, so the data never contains email addresses or other personal contact details.

## Travel prices

Each upcoming event abroad shows how to get there from Zagreb and back, with a price for every exact day you could travel.

- **Event details:** pick the day you arrive (two days before the event starts … the day after) and the day you leave (the day before it ends … two days after). Each day shows its cheapest price, and the event's own days are marked above them. The chosen day lists up to three ways to travel, cheapest first, with a button to book each bus and flight. The total and the exact times you leave and return to Zagreb are at the top.
  - **Event days / Cheapest days** jumps between the event's own dates and the cheapest pair of days.
  - Dearer ways are only listed when they're clearly faster, and slower ones only when they really save something.
  - Journeys with a change are drawn to scale: riding, waiting (purple when it runs through the night), riding again. Flights use their real time in the air, so time zones don't stretch them.
- **Calendar and event list:** the round trip on the event's own days. The list adds the cheapest days when they save at least €5.
- **Price colours:** a round trip is coloured against the other events' trips: green for the cheapest third, yellow for the middle, red for the priciest third. In the day picker, green marks the cheapest days.

- **Where the prices come from:** [zagflights](https://github.com/zkristo/google-flights) (public), run as `zagflights events data/events.json --out data/flights.json`. It combines:
  - live FlixBus buses to nearby airports (Zagreb, Ljubljana, Venice, Treviso, Trieste, Bologna, Bergamo, Vienna, Bratislava, Budapest, Belgrade and others), and all the way to the event's city;
  - Kiwi.com flights, with Ryanair, Wizz Air and easyJet fares taken from the airlines themselves;
  - cheap first flights out of Zagreb.
  Every airport and every day is searched on its own. The way out and the way back are priced separately, so you can fly into one airport and out of another.
- **Which events:** in-person events with an `airports` list (bus + flight) or a `bus` city (FlixBus alone, for places an easy bus ride from Zagreb such as Ljubljana, Budapest, Graz, Vienna, Trieste or Belgrade). The routine fills in one of the two when it adds an event.
- **How fresh:** after the emails, the nightly routine re-prices each event whose prices are older than 20 hours, and any that are new or changed. The site shows when each price was checked. GitHub Actions isn't a good place for this: Kiwi stops answering GitHub's shared addresses after about ten searches. If a search fails, the last good prices stay for up to three days.

Prices are snapshots for one person with a small bag. Every bus and flight is a separate ticket, so check the booking page before you buy, and leave time between connections.
