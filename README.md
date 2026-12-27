# TripMind AI · Cinematic

**Intelligent travel planning and route optimization for India**

Plan a trip across **25 destinations and 250 attractions**. Choose a budget, pace and interests, then inspect the route, the cost of each day and the reason behind every stop. TripMind AI is a Fundamentals of Artificial Intelligence project that runs in the browser without a backend, account or API key.

[Quick start](#quick-start) · [Screenshots](#screenshots) · [Algorithms](#how-the-ai-works) · [Deployment](#deployment) · [Technical guide and viva questions](PROJECT_GUIDE.md)

![TripMind AI Cinematic homepage with floating destination photographs](docs/screenshots/cinematic.jpg)

## Editions and live demos

| Edition | Experience | Source | Live demo |
| --- | --- | --- | --- |
| **Cinematic** | Scroll through floating photographs, a rotating carousel, a mosaic and an interactive city explorer. | [`main`](https://github.com/vikascheekatimalladev/TripMind-AI/tree/main) | [Open Cinematic](https://tripmind-ai-seven.vercel.app/) |
| **Lite** | Search a responsive destination grid or open the planner from a photographic homepage. Uses native scrolling and CSS transitions. | [`lite`](https://github.com/vikascheekatimalladev/TripMind-AI/tree/lite) | [Open Lite](https://tripmind-lite.vercel.app/) |

Both editions share the same planning engine, dataset, trip format and travel tools. This branch contains **Cinematic**.

## Features

- **Discover** destinations by region, climate, interests, cost or attraction. Compare up to three cities and inspect the recommendation scores.
- **Plan** one to seven days for 1–20 travellers. Choose a daily base, set a group budget in INR, and mark required or excluded attractions.
- **Edit** stops by dragging or using the arrow controls. Lock visits, change days and reoptimize the order within each day.
- **Inspect** each route on a geographic map or a weighted graph. Replay A* and Uniform Cost Search side by side.
- **Manage costs** with estimated category totals, actual expenses and shared bills. Compare suggested stay areas, enter confirmed costs and open external booking searches.
- **Prepare and share** with an optional weather forecast, packing checklist, saved trips, JSON import and export, and a printable itinerary. Select **Print / PDF → Save as PDF** in a supported browser.

## Quick start

Use Node.js 24, npm and Git. A private repository requires GitHub access. Authenticate with your usual Git credential manager or GitHub CLI.

```sh
git clone --branch main https://github.com/vikascheekatimalladev/TripMind-AI.git
cd TripMind-AI
npm ci
npm run dev
```

Open the URL printed by Vite, normally [localhost:5173](http://localhost:5173). No environment file is required to plan a trip.

**Try it** · Open **Trip Planner**, choose Goa, three days, ₹10,000, Balanced pace, Beaches and Nature. Generate a plan, open a route leg and choose **Compare this leg** to see how the two searches reach the same goal.

### Development commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install the versions pinned in `package-lock.json`. |
| `npm run dev` | Start the Vite development server. |
| `npm test` | Run the Node test suites, including independent shortest-path and schedule checks. |
| `npx tsc --noEmit` | Check TypeScript without writing files. |
| `npm run build` | Type-check and build the static site in `dist/`. |
| `npm run preview` | Serve the latest build locally, normally on port 4173. |

To run both editions together, clone each branch into its own directory and run `npm ci` and `npm run dev` in both. Use the same hostname. The footer links pair ports 5173 and 5174 in development, or 4173 and 4174 in preview.

## Screenshots

### Lite homepage

![TripMind AI Lite with the Hampi hero and searchable city grid](docs/screenshots/lite.jpg)

### Day-by-day itinerary

![Generated Goa itinerary with costs, day tabs and the route graph](docs/screenshots/itinerary.jpg)

### Search comparison

![Dark theme comparison of A* and Uniform Cost Search on the same Hyderabad route](docs/screenshots/search.jpg)

These are captures of the running production builds. The comparison shows one measured run. Timings vary with the browser and hardware.

## Technology stack and architecture

| Layer | Implementation |
| --- | --- |
| Interface | React, TypeScript, Tailwind CSS, Lucide React, Inter and Plus Jakarta Sans |
| Homepage | GSAP ScrollTrigger and CSS 3D transforms, with Framer Motion for page transitions |
| Visualization | Leaflet, OpenStreetMap tiles, Recharts and an interactive SVG graph |
| Planning | TypeScript modules, local JSON datasets and browser storage |
| Tooling | Vite, npm, TypeScript and the Node test runner |

```mermaid
flowchart TD
  UI[React planner] --> Pref[Preferences and validation]
  Data[Local JSON catalogue] --> Rank[Destination ranking]
  Pref --> Rank
  Rank --> Plan[Constraint planner]
  Pref --> Plan
  Data --> Graph[Weighted graph]
  Graph --> Search[A* and Uniform Cost Search]
  Search --> Plan
  Search --> Replay[Search replay]
  Plan --> Trip[Editable itinerary]
  Trip <--> Store[Local storage and JSON]
  Trip --> Print[Print or PDF]
  Trip --> Tools[Budget, stays and packing]
  Trip --> Online[Optional map tiles and forecasts]
```

[The application shell](src/main.tsx) handles navigation and theme preferences. [The workspace](src/Workspace.tsx) loads the travel screens on demand. [The AI modules](src/ai/) operate independently of React. Only optional online features and external links need a network connection once the application is loaded.

## How the AI works

### 1. Rank destinations

[The recommender](src/ai/recommend.ts) generates a reference schedule for each city. It adds five rounded components worth up to 100 points in total.

| Factor | Maximum | Basis |
| --- | ---: | --- |
| Affordability | 30 | Personal budget relative to estimated cost per traveller |
| Interests | 30 | Fraction of requested interests covered by scheduled stops |
| Climate | 15 | Exact, neighbouring or different climate categories |
| Duration | 15 | Scheduled visits relative to capacity at the selected pace |
| Group fit | 10 | Share of visits matching the group profile |

For a personal budget $B$ and estimated per-person cost $C$, affordability is $\mathrm{round}(30\min(1,(B/C)^2))$. The final score expresses a preference match. Ties favour the lower estimated cost.

### 2. Build the route graph

[Graph construction](src/ai/graph.ts) uses one daily base and ten attraction nodes. Each node connects to its three nearest neighbours through undirected edges. The builder joins disconnected clusters until every node is reachable.

For latitudes $\phi$ and longitudes $\lambda$ in radians, the Haversine distance in kilometres is

$$
a = \sin^2(\Delta\phi/2) + \cos(\phi_1)\cos(\phi_2)\sin^2(\Delta\lambda/2)
$$

$$
d = 2 \times 6371 \times \arcsin(\sqrt{a})
$$

An edge has simulated cost $w(u,v)=\lceil 125d(u,v)\rceil/100$ km. This scales the direct distance by 1.25 and rounds upward to 0.01 km. Fares in INR are calculated separately.

### 3. Find shortest paths

Both [search algorithms](src/ai/search.ts) relax adjacent edges and reconstruct the route from parent pointers. The frontier priority determines which node is expanded next.

| Algorithm | Priority | Interpretation |
| --- | --- | --- |
| Uniform Cost Search | $g(n)$ | Lowest accumulated distance from the start |
| A* Search | $g(n)+h(n)$ | Accumulated distance plus direct distance to the goal |

A* uses $h(n)=d(n,\mathrm{goal})$. The triangle inequality and the edge scaling give

$$
h(u) \leq d(u,v)+h(v) \leq w(u,v)+h(v).
$$

The heuristic is consistent and admissible. Both methods find a shortest path on this simulated graph. The comparison records frontier snapshots and expansions, reconstructs each path and measures mean search time over 1,000 executions per algorithm.

### 4. Select and schedule visits

[The planner](src/ai/planner.ts) tracks the day, location, visited attractions, elapsed minutes and group spending. Each candidate must fit the remaining budget and the daily time limit, including the return to base. The standard greedy planner ranks feasible visits using

```text
score = 50 × matched interest tags
        − 0.45 × incoming travel minutes
        − (incoming fare + entry fees + return fare) / 50
        − visiting minutes / 20
```

Relaxed, Balanced and Adventurous days allow up to 300, 420 and 600 minutes respectively. Required stops use a separate feasible-insertion procedure. The optional optimizer tries permutations of the current stops within each day. The shortest-path guarantee applies to each leg. The full multi-day schedule remains a heuristic solution.

See the [technical guide](PROJECT_GUIDE.md) for worked assumptions, stay scoring, test coverage and viva questions.

## Deployment

The public sites run on Vercel. The `tripmind-ai` project serves the Cinematic build from `main`, and `tripmind-lite` serves Lite from `lite`. The GitHub repository stays private.

1. Use separate Vercel projects for the two branches. Serve each at its own domain root. Routes such as `/#plan/Goa` load the root document on refresh, so no catch-all rewrite is needed.
2. Use Node.js 24 and the Vite preset. [vercel.json](vercel.json) defines the build settings. Install with `npm ci`, run `npm test`, build with `npm run build` and publish only `dist/`.
3. Set the other edition’s URL in the build environment. For local configuration, copy [.env.example](.env.example) to `.env.local`.

   | Build | Public variable | Value |
   | --- | --- | --- |
   | Cinematic | `VITE_LITE_URL` | Absolute HTTPS URL of Lite |
   | Lite | `VITE_CINEMATIC_URL` | Absolute HTTPS URL of Cinematic |

4. Rebuild after setting the URLs. Verify both footer switches, a generated itinerary, refresh and JSON import. If an address changes, update the other project’s variable and the demo links in both READMEs.

Vite embeds these variables in the client bundle. Keep credentials out of them. Outside loopback hosts, the switch is hidden when its target is missing or invalid.

## Privacy and limitations

- **Transfers** · Browser localStorage belongs to a specific scheme, host and port. To move a trip, select **Export JSON**, open the other edition and choose **Saved Trips → Import JSON**. The import creates an independent copy and recalculates routes and estimates. Trip files may include private expenses, dates and lodging details.
- **Estimates** · The model uses simulated roads, fares, entry fees, stay prices and travel times. It omits live traffic, opening hours and transit timetables. Verify costs, accessibility and availability with providers.
- **Online services** · Opening a geographic map requests tiles. Requesting weather sends the base coordinates and forecast dates to Open-Meteo. Provider availability and external booking parameters may change. Core planning and the schematic graph run locally.
- **Scope** · This educational dataset covers 25 destinations in India. Greedy planning can miss feasible alternatives or a better overall schedule.

## Data sources and image credits

- [Attraction catalogue](src/data/destinations.json) and [local guide](src/data/guide.json). Of 250 attraction records, 142 link to English [Wikivoyage](https://en.wikivoyage.org/) articles. Those coordinates are credited to the respective contributors under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The remaining 108 pins are approximate references.
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) provide map data. Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) before scaling a deployment. Forecasts come from [Open-Meteo](https://open-meteo.com/en/docs).
- Five original destination covers are AI-generated illustrations. [Artwork notes](ARTWORK.md) describe them. Wikimedia Commons photographs retain their individual licences. See the [Cinematic photo credits](https://github.com/vikascheekatimalladev/TripMind-AI/blob/main/public/images/postcards/credits.txt) and [Lite photo credits](https://github.com/vikascheekatimalladev/TripMind-AI/blob/lite/public/images/postcards/credits.txt) for the images in the app and screenshots.
