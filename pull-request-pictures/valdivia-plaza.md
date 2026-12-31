## What this adds

The 17 buildings on the four sides of Plaza de la República, and 20 more on Independencia, Maipú and Paseo Libertad beside it. Among them are the city hall, Correos de Chile, Club de la Unión, Edificio Libertad and Chile Atiende. They were plain blocks, some of them far too tall, because the satellite heights read too high downtown.

It changes only files in `buildings/`, plus `SOURCES.md` and `LESSONS.md`: 39 files in one place.

- Heights are estimated from floors and doors in the photos, so they can be off by a meter or two. Each file says so in `notes`. No `height` is filled in as a fact.
- Sides that no photo shows are plain. Lettering, logos and murals are left out.
- Ten more buildings on these streets have no open photo, so they are not included.

## Picture

![The plaza from above and up close, and the streets west of it](https://raw.githubusercontent.com/luisns/opencities/bb7830b0a265870eead1a7fb8fd11fd97afcbcf0/pull-request-pictures/valdivia-plaza.jpg)

## Sources

- Outlines: OpenStreetMap.
- Shapes, windows and colors: openly licensed photos. Wikimedia Commons, by Charlie danvers and Hour.poing (CC BY-SA 4.0) and Ivotoledo45 (CC BY-SA 3.0). Mapillary, by ariellopez, alvarobernal, Cristian_ and SolutivaSistemas (CC BY-SA 4.0).
- Each building's file links to its own photos in `shapeSources`, and `SOURCES.md` lists the photographers. No photo is included.

## Checks

- [x] My branch has the newest `main`, and `npm run check`, `npm run neighbors` and `npm test` pass. I changed no limit or check to get there
- [x] I looked at it on the running site, from far away and up close, or it changes nothing that anyone can see there
- [x] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor

I looked at pictures of the running site from ten viewpoints, eight from above and two up close. I did not measure the speed. The full `npm test` passed on `main` as of 45bc673f2. After bringing in the newest `main` I ran `npm run check` and `npm run neighbors` again.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01A1kZxqs6nV68BkbvaxGtkh
