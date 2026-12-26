# TripMind AI Cinematic

**Intelligent Travel Planning and Route Optimization System** · `main` branch

A Fundamentals of Artificial Intelligence mini-project built with React and TypeScript. All search, scheduling and storage happen in the browser. The application requires no API key, sign-in, database or backend.

## Abstract

TripMind AI generates a day-by-day travel itinerary for 1–20 travellers across 25 Indian destinations. A weighted destination recommender helps users compare options before planning. The user chooses a local starting point, a total INR budget, the number of days, interests and a pace. A weighted graph represents possible routes. A* finds short paths between locations, and a greedy planner selects visits under time and budget constraints. The comparison page runs A* and Uniform Cost Search (UCS) on the same endpoints and displays their actual search traces.

**Scope of the results.** Distances, coordinates, available connections, prices and travel times are estimates or simulations for coursework. The shortest-path guarantee applies to individual legs of the model graph. The full itinerary is a heuristic recommendation.

## Problem statement and objectives

Popular attractions can be far apart, and entry fees alone do not capture the cost of visiting them. A traveller needs an order of visits that leaves enough money and time to return each day.

- Model travel knowledge with a small, inspectable local dataset.
- Find shortest paths and illustrate the effect of an informed heuristic.
- Prefer attractions matching personal interests while enforcing hard spending and time limits.
- Show daily travel, visiting times, costs and remaining funds.
- Let students inspect algorithm behaviour and keep itineraries on their device.

## Installation and commands

Use Node.js 24 and npm. The project was tested with Node 24.16.0. Node runs the TypeScript algorithm sources directly in the tests.

From the project directory, run the following commands.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite, usually `http://localhost:5173`. For a separate TypeScript check, run `npx tsc --noEmit`. The initial installation downloads the npm dependencies. Fonts, illustrations, data and application code are bundled locally. After installation the core planner, expense tools, itinerary editor, graph, checklists and local saves work on the local server without internet access. Geographic tiles and new forecasts need a network connection.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the algorithm and itinerary tests with Node's built-in test runner |
| `npm run build` | Type-check and create the static production bundle in `dist/` |
| `npm run preview` | Serve the built bundle, usually on port 4173 |

Use the Vite URL instead of opening the HTML file directly. Browser storage belongs to the origin, so development and preview URLs have separate saved trips. To run from a source ZIP, extract it before running the installation commands.

## Editions and configuration

**Cinematic** (`main`) has a scroll-driven photographic introduction. **Lite** (`lite`) has a photo hero and searchable grid. Both use the same 25 destinations, 250 attractions, planner, algorithms, travel tools and JSON trip format.

For local comparison, run the same commands in separate checkouts. Cinematic defaults to port 5173 for development and 4173 for preview. Lite uses 5174 and 4174. Use the same hostname for both, for example `127.0.0.1`. Run both servers to use the footer switches locally. The switch opens a new tab to keep the original draft available.

Before a public build, set the other edition’s absolute HTTPS address in the build environment or copy [.env.example](.env.example) to `.env.local` and fill it in. Cinematic reads `VITE_LITE_URL` and Lite reads `VITE_CINEMATIC_URL`. Restart Vite or rebuild after changing values. Vite embeds these public values in JavaScript. Never include credentials. Outside loopback hosts, an unset or invalid target hides the switch. Serve each build at its own site root.

**Transferring trips.** Browser localStorage is scoped to the origin (scheme, host and port). Trips do not automatically move across domains, ports, devices or browser profiles. Select **Export JSON** for each trip, switch editions, then use **Saved Trips → Import JSON**. This creates an independent copy. No trip data travels in the switch URL.

## Three-minute viva walkthrough

1. Open **Destinations** on the homepage and choose **Goa**. Choose Panjim Bus Stand, ₹10,000, three days, Beaches and Nature, and Balanced pace. Generate the itinerary.
2. Switch days. Read **Why this stop?** for a matched interest and an extra stop. Show how every sightseeing day starts at 9 AM, includes travel and ends back at the base. Pick **Show leg** and select a graph node to inspect its direct neighbours.
3. Open **Compare this leg**. For a longer example, open **AI Comparison** from the header and use Hyderabad Deccan Station to Shilparamam. Click **Visualize search**, pause and step forward. Point out the equal shortest distances and compare the explored nodes. Times vary by run.
4. Use Back until the itinerary opens. Show the expenses chart and choose **Print / PDF**. Save the trip in the app, then regenerate it. Reopen the original in **Saved Trips**. Deletion asks for confirmation.
5. Edit the trip and enter ₹100. Show how the planner explains the minimum cost for essentials and one feasible outing.

## Interactive homepage

Choose **Start Planning** or **Trip Planner** at any time to skip the introduction. Use **Destinations** to jump to the explorer. The progress bar has five scene controls. On a keyboard, focus a city, use the up and down arrows, Home or End to change the selection, and press Enter to plan. On touchscreens, tap an inactive city to preview it, then tap its name or the planning link to open the planner. The closing button uses the current destination.

The orbit headline and city attraction counts come from the JSON catalogue via a small Vite build-time summary. Use the arrows in the destination scene to cycle through Signature India, Southern gems, Hill escapes, Living history and City to summit. Each has five featured cities. **Explore all destinations** opens the searchable catalogue. The images and links change on the existing 15 card elements. The homepage loads separately from the planner. One GSAP ScrollTrigger pins the stage and maps native scroll progress to CSS 3D transforms on the same 15 cards. The cards move from a scattered layout through a rotating ring, a tilted mosaic and a destination stack. The selected card expands to fill the screen. Reduced motion disables idle drift and mouse parallax, limits rotation and follows scroll directly. The homepage uses a cinematic dark background in both themes. The functional pages use the selected light or dark theme.

## Planning workflow

1. **Explore** searches by destination, state or attraction. Filter by region, category, interest and three-day local cost for a solo traveller. Select up to three places to compare. The comparison panel includes the selected starting city and travel allowance. The initial profile uses Hyderabad, three days and ₹10,000 per person.
2. **Find my destination** collects the origin, group, dates or days, climate preference, pace, interests and individual budget. Press **Rank destinations** after changing inputs. Inspect the score components and the cost of a sample schedule. **Plan** carries the matched interests, dates and group budget into the planner. If the catalogue has no matching tag for a place, the planner starts with all available tags.
3. **Trip Planner** accepts a whole-group budget in INR. A local starting point is the daily base. An optional starting city adds a simulated return fare. Select a travel mode, accommodation and transport. Mark must-visit or excluded attractions. Dates are inclusive. No opening hours are assumed.
4. **Edit stops** allows dragging within a day, moving by arrows, transferring to another day, replacing, adding, locking or removing. A lock requires inclusion. A destination can be crossed as an intermediate graph node without counting as a visit. Invalid edits leave the previous trip intact. **Reoptimize all days** tries every order of the current visits within each day, retaining shorter feasible routes.
5. **Trip expenses** separates planned amounts from recorded purchases. Change unit rates to reprice the plan or log an actual expense for one traveller or for everyone. A shared bill is divided equally to the paise, with any remainder assigned one paise at a time in traveller order. Actual spending can exceed the budget. Its remaining balance is shown separately.
6. Select **Geographic map** for numbered pins and simulated paths. The default **AI graph** remains available offline. Choose **Get forecast** for dated trips. Forecast advice is optional and leaves the schedule unchanged. Add or tick packing items on the itinerary.

## Accommodation and practical assistance

### Recommended stays

Open a generated itinerary and select **Recommended stays**. Adjust the group allowance to immediately rerank estimates, then select **Set allocation** to retain the target. The nightly filter applies to the estimated midpoint per room or per hostel bed. Compare up to three alternatives. **Use area & estimate** changes both the daily base and the accommodation estimate. **Change just the daily base** leaves the current price in place.

The model considers seven lodging types across the catalogue. A hub, local neighbourhood, urban centre, heritage area or retreat has a curated mix of suggested types, interest tags and price factors. No hotel is assumed to exist at the reference pin. For each area the planner recalculates the selected visits and their return legs. Recommendations use the resulting local ride cost and the mean great-circle distance to scheduled stops. Infeasible schedules and prices outside the allowance cannot be applied. The preview gives different feasible areas a place before repeating an area. **Show all** orders options by feasibility, total points and then cost.

| Stay component | Points | Rule |
| --- | ---: | --- |
| Proximity | 30 | 30 divided by 1 plus mean straight-line distance in km divided by 5 |
| Rides | 20 | 20 times the ratio of cheapest feasible ride cost plus ₹1 to this area's ride cost plus ₹1 |
| Affordability | 25 | Within the cap, subtract five times the fraction used from 25. Above the cap, multiply 20 by cap divided by cost |
| Preference | 25 | 10 for a matching accommodation tier, 10 for group fit and 5 for an area interest match |

Scores use rounded components. These weights are design choices. Step-free access remains unverified and does not contribute points.

- Nights equal days minus one. A one-day plan has no overnight charge. Private rooms are shared by up to two people. Hostels use one bed per traveller.
- Available funds equal the whole budget less meals, tickets, local rides and any intercity allowance. The cap is the lower of these funds at the current base and the user's stay allocation. The initial allocation is the planned stay cost.
- The maximum affordable room rate is `floor(cap / (nights × ceil(travellers / 2)))`. For hostel beds, divide by nights times travellers. Four friends with ₹12,800 allocated across four nights can spend ₹1,600 per room or ₹800 per bed each night, provided the rest of the trip fits.
- Multiply the city room estimate by the type and neighbourhood factors in [stays.ts](src/ai/stays.ts). In this simulation Friday and Saturday nights have a 10% premium when dates are known. Round the average to whole rupees. The display range is ±20%. Use the midpoint times nights times units for the group total and check against the revised ride costs. These are illustrative assumptions, with no live quote or tax information.
- **Enter a booked hotel or actual price** accepts an optional property name with decimal latitude and longitude. The pin must be within 100 km of a city starting point. No geocoder is used. An optional all-inclusive group total overrides the estimate. A total over the allocated amount raises a warning. If the whole trip exceeds its budget or a day exceeds its time window, the prior schedule is kept. Clear the total to switch back to an estimate.

The chosen point replaces node zero. The graph retains all attraction IDs and is rebuilt with the existing neighbour and bridge rules. A* reprices every leg and recalculates the schedule. UCS independently checks leg distances on a base change. Day assignments and visit order stay intact unless the user edits them. The graph, geographic pins, PDF, expense totals, comparison and saved JSON share this base. A change can alter edges between other nodes as well. Local rides are simulated.

### External providers and privacy

The app opens searches in new tabs. There is no hotel inventory, account, booking, affiliate code, reservation status or payment processing. The user completes searches with the provider. No automated collection of listings is used.

| Link | Details supplied |
| --- | --- |
| Booking.com | City, all travellers as adults and two-person room count via `ss`, `group_adults`, `no_rooms`. Adds `checkin` and `checkout` for dated overnight trips. Check child ages and dormitory arrangements manually |
| MakeMyTrip, Agoda and Goibibo | Destination pages with platform-specific spellings. Confirm dates, guests and filters on the site |
| Hostelworld | City pages for backpacker hostel suggestions |
| [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started) | Attraction and area coordinates, hotel or dining searches, or city-to-city driving directions |
| IRCTC, redBus, MakeMyTrip flights and buses | Provider search forms. Enter journey details there. No unverified fare filters, dates, route codes or seat parameters are inserted |

Providers can redirect, block automated browsers, ask for verification or change accepted parameters. A successful HTTP response does not establish availability or correct prefill. **Copy search details** provides a fallback. The app uses Leh as the local base for Ladakh searches. External clicks share the selected search parameters with that provider. Hotel coordinates are saved with the trip and its export. Requesting weather sends the selected base coordinates to Open-Meteo. A geographic map requests viewport tiles from OpenStreetMap.

**Getting there** accepts a departure city from the catalogue and uses the itinerary destination. Enter a whole-group round-trip total to replace the estimated intercity amount exactly, even when it cannot be divided evenly. Local fares remain separate. Booked totals replace estimates in the plan. Log paid expenses separately to avoid confusing planned commitments with money already spent.

**Local guide** includes transport modes, regional dishes, dining areas, trip tips, area pins and official visitor resources. The 75 neighbourhoods use nearby named reference points from the existing destination data. Area types and prices are suggested search profiles. See the [guide records](src/data/guide.json), [Wikivoyage India](https://en.wikivoyage.org/wiki/India) destination guides and [Incredible India](https://www.incredibleindia.gov.in/en) for context. India's emergency response number 112 is documented by the [Ministry of Home Affairs](https://www.mha.gov.in/sites/default/files/AnnualReport_27122024.pdf#page=268). Check property and transport details directly.

## Saving and printing an itinerary

**Save trip** keeps an itinerary in LocalStorage on this device. To make a portable copy, open a new or saved itinerary and select **Print / PDF**. Select **Save as PDF** in the browser print dialog, or choose a printer. On macOS the system dialog also offers a PDF menu. All days are included, regardless of the active dashboard tab. The print view uses a light background and includes the base, journey and visit times, returns, stop explanations and budget breakdown. The interactive graph and chart remain in the app.

Saved itineraries update automatically after successful edits. **Edit** regenerates the schedule for the same destination under its current ID. Changing the city creates a new draft. **Regenerate** creates a separate suggestion when the schedule changes. Duplicate a trip before experimenting to preserve the original. **Saved Trips** supports renaming, duplication, deletion with confirmation and JSON import. **Export JSON** includes preferences, actual expenses and the checklist. Treat these files as private. Import one trip per file, up to 2 MB. A new ID is assigned and the route and estimated totals are recalculated from validated node IDs. The existing `tripmind.trips.v1` key and original attraction order are retained. Older trips without group settings default to solo rates.

## Stack and architecture

| Layer | Technology and role |
| --- | --- |
| UI | React, TypeScript, Tailwind CSS, Lucide React, Framer Motion, GSAP and ScrollTrigger |
| Views | Recharts expense chart, Leaflet map and an interactive SVG node-link diagram |
| Logic | Pure TypeScript graph construction, search and planning modules |
| Data | Local JSON for travel information and LocalStorage for saved trips and theme |
| Tooling | Vite, TypeScript compiler, Node test runner |

```text
User preferences ──► validation ──► constraint planner ──► itinerary ──► LocalStorage
                                          │   ▲
Local JSON ──► weighted graph ─────────► A* ──┘
                      │
                      └──► A* and UCS on identical endpoints ──► metrics and replay
```

| File | What to explain |
| --- | --- |
| [destinations.json](src/data/destinations.json) | Knowledge base with 250 attractions, three starting points per destination and nightly rates |
| [graph.ts](src/ai/graph.ts) | Haversine distance and weighted adjacency lists |
| [search.ts](src/ai/search.ts) | Frontier, relaxation, parent links, expansion trace and benchmark |
| [planner.ts](src/ai/planner.ts) | Preferences, state transitions, feasibility checks, scoring and daily totals |
| [main.tsx](src/main.tsx) | Hash navigation, theme and draft state |
| [Workspace.tsx](src/Workspace.tsx) | Lazy-loaded catalogue, planning, comparison and storage workspace |
| [recommend.ts](src/ai/recommend.ts) | Preference scoring and reference schedules |
| [options.ts](src/ai/options.ts) and [expenses.ts](src/ai/expenses.ts) | Date checks, group costs, rates and bill splitting |
| [travel.ts](src/ai/travel.ts) | Forecast window, weather guidance and packing rules |
| [storage.ts](src/ai/storage.ts) | Validation and reconstruction of saved or imported trips |
| [GeoMap.tsx](src/components/GeoMap.tsx) | On-demand Leaflet map with OpenStreetMap attribution |
| [TravelHelp.tsx](src/components/TravelHelp.tsx) | Lazy-loaded stays, travel and local guide screens |
| [stays.ts](src/ai/stays.ts) and [links.ts](src/ai/links.ts) | Area evaluation, stay scoring, route verification and external search builders |
| [stays.test.mjs](tests/stays.test.mjs) | Shared units, four destination scenarios, manual base changes, constraints and URL checks |
| [expanded.test.mjs](tests/expanded.test.mjs) | Catalogue, recommendations, editing, expenses, dates and persistence tests |
| [pages](src/pages/) | Home, planner, itinerary, comparison, saved trips and project explanation |
| [TripPrint.tsx](src/components/TripPrint.tsx) | Print-only itinerary for all days, using the same trip and explanations as the dashboard |
| [Homepage animation](src/story/animate.ts) | Pose interpolation, depth, scroll progress, pointer movement and cleanup |
| [Network.tsx](src/components/Network.tsx) | Shared interactive graph for the itinerary and comparison |
| [ai.test.mjs](tests/ai.test.mjs) | Independent shortest-path checks and schedule invariants |

## Knowledge representation and state space

Each attraction has a name, description, primary category, interest tags, latitude and longitude in degrees, entry fee in rupees, visiting time in minutes and a local access charge in rupees (`travelCost`). The latter models costs such as parking or a transfer. No charge or visiting time is added when a route merely passes a node.

The graph has 11 nodes for a selected destination and base. Node 0 is the base. Nodes 1–10 correspond to attractions in dataset order. Each location connects to its three nearest neighbours. Connections are undirected. If clusters are disconnected, the closest pair joining the reached and unreached sets is connected until all nodes are reachable.

- **Search state** is the current node. An action follows an adjacent edge. The start and goal are chosen locations. The path cost is the sum of edge weights.
- **Planning state** is `(day, current node, visited set, elapsed minutes today, total spent)`. A transition visits a new attraction or returns to the base to end the day. The visited set and spending persist across days. Planning stops after the requested days.

The network view spreads crowded markers apart. Its displayed pixel lengths are schematic. Calculations always use the original coordinates and edge weights.

## Data sources and network use

- The catalogue covers Hyderabad, Vijayawada, Visakhapatnam, Bengaluru, Goa, Chennai, Kochi, Munnar, Ooty, Mysuru, Hampi, Tirupati, Pondicherry, Delhi, Agra, Manali, Shimla, Rishikesh, Varanasi, Ladakh (Leh area), Mumbai, Jaipur, Udaipur, Darjeeling and Shillong. The cinematic opening starts with the original five and has five switchable collections. Catalogue images load lazily and the full dataset is outside the homepage bundle.
- The five original city datasets were retained. Of the 250 attraction pins, 142 carry a source link to the relevant English [Wikivoyage](https://en.wikivoyage.org/) destination article, including [Munnar](https://en.wikivoyage.org/wiki/Munnar), [Hampi](https://en.wikivoyage.org/wiki/Hampi) and [Leh](https://en.wikivoyage.org/wiki/Leh). These listing coordinates are credited to the respective Wikivoyage contributors under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The remaining 108 are approximate reference pins. The catalogue contains independently written descriptions and simulated planning values. Source links indicate provenance. All pins can differ from actual entrances. No point has been field surveyed for this project.
- Fees, access costs, visit lengths, lodging, climate classes, indoor labels and group preferences are estimates or heuristics. Access is marked unverified. Dietary and step-free preferences produce reminders only. Verify routes, accessibility, seasonal restrictions, altitude requirements, permits and opening times independently.
- [Leaflet](https://leafletjs.com/) requests visible tiles from [OpenStreetMap](https://www.openstreetmap.org/copyright) only when a map is opened. The app keeps browser caching, visible credits and the default browser referrer. It has no bulk downloader or offline tile cache. Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) and arrange a suitable provider for heavier deployments. Lines connect graph points and cannot provide turn-by-turn directions.
- [Open-Meteo forecasts](https://open-meteo.com/en/docs) are requested on demand using the selected base coordinates and eligible dates in India, from today through day 15. Attribution follows [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This coursework uses the [non-commercial free API](https://open-meteo.com/en/terms). The browser contacts those providers directly. No trip file is uploaded. Missing data or network failure produces a message. Heat of 35 °C or above or peak rain probability of at least 50% favours indoor ideas. Other forecasts show outdoor ideas. The app suggests up to two unscheduled, non-excluded places when available.
- Packing rules use destination geography, climate, duration, scheduled activities, group, pace, diet and access needs. Saved trips retain checked and custom items.

## Algorithms

### Weighted destination recommendation

For each city the program generates a reference itinerary with a generous ceiling and the requested pace. This avoids making an expensive city appear cheap by dropping nearly every stop. A user can still request a shorter or tighter plan. The five components are rounded individually.

| Signal | Maximum | Calculation |
| --- | ---: | --- |
| Budget | 30 | Multiply 30 by the smaller of 1 and the squared ratio of personal budget to estimated cost per person |
| Interests | 30 | Share of requested interests covered by scheduled stops |
| Climate | 15 | 15 for any or exact match, 7 for neighbouring bins, 0 otherwise. November–February uses a cooler northern-region rule |
| Duration | 15 | Scheduled visits divided by the smaller of 10 and days times the pace limit |
| Group | 10 | Share of visits tagged with at least one interest associated with the group profile |

A score is a preference match, not a probability. Ties prefer the lower per-person estimate. Solo and couple use one and two travellers respectively. Friends and family use four for ranking and are editable during planning. The group rules associate solo trips with culture, spirituality or food, couples with nature, beaches or heritage, families with culture, nature or heritage and friends with adventure, food, shopping or beaches. These assumptions are subjective.


### Distance and A* Search

The Haversine formula computes great-circle distance in kilometres using an Earth radius of 6,371 km. A simulated edge costs 1.25 times that distance, rounded **up** to the nearest 0.01 km. The heuristic is the unscaled great-circle distance to the goal.

A* expands the frontier node with minimum `f(n) = g(n) + h(n)`, where `g` is the best known accumulated distance and `h` estimates the remaining distance. For each neighbour, a shorter route updates its cost and parent. When the goal is removed from the frontier, the parent chain reconstructs the path.

The triangle inequality gives `h(u) ≤ distance(u,v) + h(v) ≤ edge(u,v) + h(v)`. This makes the heuristic consistent. It is also admissible because it never overestimates the shortest remaining graph distance. A closed node therefore needs no reopening in this model.

### Uniform Cost Search

UCS uses the same relaxation and path reconstruction with `h = 0`. It always expands the frontier node with the lowest `g`. With these positive weights, this is Dijkstra's shortest-path method stopped when the goal is selected. Both algorithms return an empty path and infinite cost if the frontier runs out before reaching the goal.

A linear scan of the frontier is easy to inspect for 11 nodes. For V vertices and E edges, worst-case search time is O(V² + E). Adjacency lists use O(V + E) space. The additional saved frontier snapshots can use O(V²) space. The planner caches routes by ordered endpoint pair for the duration of one plan.

### Comparison and visualization

Each expansion records the node, `g`, `h` and remaining frontier. **Nodes explored** counts nodes removed from the frontier, including the goal. The page measures elapsed time with `performance.now()` over 1,000 searches and displays mean milliseconds per search, excluding React rendering. Timing noise, browser precision, warm-up and workload matter on such small inputs. A* can explore fewer nodes and still take longer.

The replay uses the recorded steps. Orange marks the current node, purple marks the frontier, blue marks explored nodes and teal marks the final path. **Step** advances one expansion per algorithm until each search reaches its goal. A* displays g, h and f in kilometres. The values shown are rounded for display. A completed search keeps its final path while the other search finishes.

Path cost comes from the goal's `g` value. Total distance is calculated independently by summing the edges of the reconstructed path. Both use kilometres. Rupee costs are computed separately.

### Heuristic attraction selection and constraint planning

For each unvisited candidate, the planner obtains A* paths to the candidate and from there to the base. It rejects candidates whose travel, visit and return cannot fit. It ranks survivors by this explainable score.

```text
score = 50 × matched interest tags
        − 0.45 × incoming travel minutes
        − (incoming fare + entry fee + return fare) / 50
        − visiting minutes / 20
```

These weights are design choices. They give matching interests a substantial advantage while penalizing long or expensive detours. The planner shares remaining attractions across days, capped by pace. When possible, it reserves funds for inexpensive outings on later days. It commits one visit, updates state and repeats. The return fare is checked before each visit and paid once at the actual end of the day.

**Why this stop?** uses the same intersection of interest tags as the scoring function. When there is no match, the explanation labels the visit as an extra stop that fits the pace. Each explanation adds the incoming ride to the visit duration and adds the fare to the ticket cost. The return journey is listed separately. A stop can have a different primary category from its matching interest tags.

With no required stops, **Regenerate** rotates each day's first choice among up to three high-ranking options matching at least as many tags as the top-scored choice. Later stops are recalculated. If the same schedule is found, the app explains how to change the inputs. No itinerary or benchmark result is stored in the algorithm as an answer.

**Required visits.** With locks, the algorithm starts with the longest standalone required outings, then considers optional stops in descending interest order. For each stop it tests all day and insertion positions. It minimizes total estimated cost plus twice the travel minutes plus a 150-point penalty per stop on the target day. Each insertion includes the return leg and all fixed costs. If a required stop fails, generation stops with an explanation. Greedy insertion can miss feasible arrangements. Manual edits recompute all days. The separate within-day optimizer checks up to 5! = 120 permutations per day, preserving day assignments and constraints.

## Budget and time assumptions

| Pace | Daily window from 9 AM | Maximum visits |
| --- | --- | --- |
| Relaxed | 5 hours | 2 |
| Balanced | 7 hours | 3 |
| Adventurous | 10 hours | 5 |

- The budget covers 1–20 people for 1–7 days. Meals default to ₹350 per person per day. Shared rooms hold two people, rounded up. Stay uses `days − 1` nights at 70%, 100% or 200% of the listed room rate for Budget, Standard or Premium respectively. A selected origin adds ₹4 per person per one-way great-circle kilometre as a combined round-trip allowance. No intercity time is scheduled.
- A nonzero travel leg takes `ceil(distance × 60 / 24) + 5` minutes, assuming 24 km/h and five minutes of transfer time.
- The per-unit fare is `ceil(km × rate)` plus the attraction access charge. Local cab and private car rates default to ₹12 and ₹18 per km per vehicle with four people per vehicle. Public transit uses ₹4 per km per passenger. The base has no access charge. Entry is per traveller. The expense panel can override meal, room, local rate, entry percentage and return fare estimates.
- The planner converts each graph path distance to integer metres before rounding time and fares. At 24 km/h the speed is 400 metres per minute. This avoids adding an extra minute at floating-point boundaries.
- For example, a simulated 4 km leg takes 15 minutes. With a ₹20 access charge and ₹25 ticket it costs ₹93 before the return journey.
- If no outing fits, the app reports the time issue or the minimum required budget. A partial trip may contain free days. Preferred interests are soft goals, and the dashboard warns if none match.

## Testing

Run `npm test` for the algorithm, itinerary, storage and edition-link tests.

- **Shortest paths.** Floyd–Warshall independently computes the distance for each of 121 ordered node pairs on each of 75 destination/base graphs. Both searches are checked against all 9,075 pairs, including identical endpoints. Tests verify reconstructed routes, expansion costs, frontier membership and the heuristic’s admissibility and edge-by-edge consistency.
- **Benchmarks.** An instrumented adjacency list counts the execution of one trace plus 1,000 measured searches per algorithm. The test changes an edge weight and checks that the measured path cost and distance respond. The timing check uses the actual elapsed time, with no target speed or expected winner.
- **Schedules.** The matrix covers 25 destinations, three bases per city, three paces, durations from one to seven days, four interest profiles and four budget cases. For each profile the test computes the minimum using UCS. It checks rejection at ₹1 below the minimum, then checks schedules at the minimum, ₹1,000 above and ₹20,000 above. That gives 25,200 cases, comprising 6,300 expected rejections and 18,900 schedules. For each schedule the test reconstructs distance from edges and independently checks times, fees, the return to base, unique visits and total cost.
- **Edge cases.** Tests cover input validation, an exact daily time limit and an overrun, partial trips, regeneration, disconnected goals, a missing return path and matched versus extra stops. Normal graphs are connected by construction, so the disconnected cases use modified test graphs.

The stay fixtures use Hyderabad for three days solo with ₹10,000, Goa for five days with four friends and ₹50,000, Munnar for three days as a couple with ₹20,000 and Jaipur for three days with four family members and ₹35,000. Tests cover insufficient stay allocation, a manually entered stay over the allocation, a total exceeding the whole budget, a one-day trip, changed hotel coordinates, group transport, weekend rates, persistence, all area anchors and URL construction. Unit tests require no live network.

### Browser checks for a demonstration

Use **Saved Trips** to reopen a saved itinerary after refreshing, then check Edit, Regenerate, cancel deletion and confirm deletion. Toggle the theme and refresh. Try an insufficient budget and an empty set of interests. Replay both searches, pause and step, then switch endpoints. Check the mobile navigation and confirm that the printed itinerary includes days other than the active one. These browser checks are separate from the Node tests.

## Limitations and future enhancements

- The graph simulates local connections. Check real travel conditions, prices, access, hours and seasonal closures before travelling. Intercity travel time, shopping and optional activities are excluded.
- The model has no explicit meal breaks or opening windows. Add verified time windows, transit schedules and rest requirements in a future version.
- Greedy planning is fast and explainable but can miss a better combination. Compare it with backtracking, dynamic programming or a local route improvement method in a larger project.
- Saved trips remain in one browser profile. Clearing site data deletes them. Unsaved drafts last only in the active app session. Export a JSON copy before clearing browser data.
- The five original cover images are AI-generated illustrations. The 30 additional photographs are locally bundled with [credits and licences](public/images/postcards/credits.txt). See [artwork notes](ARTWORK.md).

## Important viva questions and answers

**1. Where is the AI?** Classical AI appears in state-space search, heuristic ranking and constraint-based planning. The program needs no model training or remote inference.

**2. Why separate search from planning?** Search asks how to get from one known point to another. Planning decides which places to visit and in what order within a budget and time window.

**3. Why use kilometres for both g and h?** Adding minutes or rupees directly to kilometres would give the priority no coherent cost unit. Here both terms measure distance.

**4. What happens if h is always zero?** A* becomes UCS with the same tie handling.

**5. Why can the searches return different routes with the same cost?** Multiple shortest paths can tie. A different expansion order can find a different equal-cost parent chain.

**6. Is the full trip optimal?** Only each searched leg has a shortest-path guarantee in the simulated graph. The planner commits greedily. The optional optimizer enumerates orders within a day, keeping day assignments fixed.

**7. How is overspending prevented?** Fixed costs are reserved first. Each prospective visit must fit together with its incoming fare, entry and a route back. The committed total is updated after each action.

**8. What is a hard constraint versus a soft preference?** A hard constraint such as the daily time cap must hold. A soft preference such as nature increases the score while allowing alternatives.

**9. Why use a graph instead of a list?** A graph describes connectivity and edge weights. A list of attractions alone cannot describe which intermediate locations a route needs.

**10. How do you verify correctness?** Compare every search with an independent all-pairs algorithm, then recompute schedule totals and check constraints in automated tests.

**11. Why is the heuristic consistent?** The great-circle distance to the goal cannot exceed the great-circle distance to a neighbour plus its distance to the goal. Every simulated edge is at least as long as the corresponding great-circle distance. Hence h(u) ≤ cost(u,v) + h(v), and h(goal) = 0.

**12. How can we tell the comparison is live?** Changing an endpoint reruns both searches. The expansion count comes from the trace, the path follows recorded parent links and a browser timer measures repeated executions. Running the same comparison again may give a different time while keeping the same path.

**13. What happens if a destination cannot be reached?** A search that exhausts its frontier returns an empty path and infinite cost. The planner skips attractions lacking a round trip and reports a problem if none remain.


**14. Why price a reference trip?** Estimating a normal schedule before applying the user budget reveals how much the intended activities would cost. The final planner enforces the budget.

**15. What happens after a drag?** The editor proposes an ordered list of node IDs. A* reconstructs the legs and the scheduler recomputes arrivals, returns, time and group costs. The editor keeps the old order if validation fails.

**16. Why can the map and graph look different?** The map plots geographic coordinates. The schematic separates nearby nodes for clarity. Both use the same simulated edge sequence.

**17. What kind of AI is the packing assistant?** It applies explicit if–then rules to known trip facts. For example, an itinerary containing a beach adds a towel and sandals.

**18. Why are actual expenses separate?** The hard budget is a planning constraint. The ledger records what was spent, including overruns, so it can reveal differences from the estimate.


**19. How does a hotel affect search?** Its coordinates replace the daily base. The graph changes and the planner recomputes each visit and return leg with A*. UCS cross-checks distances when applying the new location.

**20. Why can a cheaper room cost more overall?** A distant base can increase daily rides and push a day outside the permitted travel window. Stay scoring accounts for both proximity and simulated transport costs.

**21. Is a recommendation a real booking offer?** No. It is a transparent estimate for a type of accommodation in an area. Check actual rates and availability on the external provider and enter the confirmed group total.
