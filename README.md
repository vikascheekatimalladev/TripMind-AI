# TripMind AI – Intelligent Travel Planning and Route Optimization System

A Fundamentals of Artificial Intelligence mini-project built with React and TypeScript. All search, scheduling and storage happen in the browser. The application requires no API key, sign-in, database or backend.

## Abstract

TripMind AI generates a day-by-day travel itinerary for one person in Hyderabad, Vijayawada, Visakhapatnam, Bengaluru or Goa. The user chooses a local starting point, a total INR budget, the number of days, interests and a pace. A weighted graph represents possible routes. A* finds short paths between locations, and a greedy planner selects visits under time and budget constraints. The comparison page runs A* and Uniform Cost Search (UCS) on the same endpoints and displays their actual search traces.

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

Open the local address printed by Vite, usually `http://localhost:5173`. For a separate TypeScript check, run `npx tsc --noEmit`. The initial installation downloads the npm dependencies. Fonts, illustrations, data and application code are bundled locally. After installation the app can be demonstrated without an internet connection using the local server.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the algorithm and itinerary tests with Node's built-in test runner |
| `npm run build` | Type-check and create the static production bundle in `dist/` |
| `npm run preview` | Serve the built bundle, usually on port 4173 |

Use the Vite URL instead of opening the HTML file directly. Browser storage belongs to the origin, so development and preview URLs have separate saved trips. To run from a source ZIP, extract it before running the installation commands.

## Three-minute viva walkthrough

1. Open **Destinations** on the homepage and choose **Goa**. Choose Panjim Bus Stand, ₹10,000, three days, Beaches and Nature, and Balanced pace. Generate the itinerary.
2. Switch days. Read **Why this stop?** for a matched interest and an extra stop. Show how every sightseeing day starts at 9 AM, includes travel and ends back at the base. Pick **Show leg** and select a graph node to inspect its direct neighbours.
3. Open **Compare this leg**. For a longer example, open **AI Comparison** from the header and use Hyderabad Deccan Station to Shilparamam. Click **Visualize search**, pause and step forward. Point out the equal shortest distances and compare the explored nodes. Times vary by run.
4. Use Back until the itinerary opens. Show the expenses chart and choose **Print / PDF**. Save the trip in the app, then regenerate it. Reopen the original in **Saved Trips**. Deletion asks for confirmation.
5. Edit the trip and enter ₹100. Show how the planner explains the minimum cost for essentials and one feasible outing.

## Interactive homepage

Choose **Start Planning** or **Trip Planner** at any time to skip the introduction. Use **Destinations** to jump to the explorer. The progress bar has five scene controls. On a keyboard, focus a city, use the up and down arrows, Home or End to change the selection, and press Enter to plan. On touchscreens, tap an inactive city to preview it, then tap its name or the planning link to open the planner. The closing button uses the current destination.

The homepage loads separately from the planner. One GSAP ScrollTrigger pins the stage and maps native scroll progress to CSS 3D transforms on the same 15 cards. The cards move from a scattered layout through a rotating ring, a tilted mosaic and a destination stack. The selected card expands to fill the screen. Reduced motion disables idle drift and mouse parallax, limits rotation and follows scroll directly. The homepage uses a cinematic dark background in both themes. The functional pages use the selected light or dark theme.

## Saving and printing an itinerary

**Save trip** keeps an itinerary in LocalStorage on this device. To make a portable copy, open a new or saved itinerary and select **Print / PDF**. Select **Save as PDF** in the browser print dialog, or choose a printer. On macOS the system dialog also offers a PDF menu. All days are included, regardless of the active dashboard tab. The print view uses a light background and includes the base, journey and visit times, returns, stop explanations and budget breakdown. The interactive graph and chart remain in the app.

## Stack and architecture

| Layer | Technology and role |
| --- | --- |
| UI | React, TypeScript, Tailwind CSS, Lucide React, Framer Motion, GSAP and ScrollTrigger |
| Views | Recharts expense chart and an interactive SVG node-link diagram |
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
| [destinations.json](src/data/destinations.json) | Knowledge base with 50 attractions, three starting points per destination and nightly rates |
| [graph.ts](src/ai/graph.ts) | Haversine distance and weighted adjacency lists |
| [search.ts](src/ai/search.ts) | Frontier, relaxation, parent links, expansion trace and benchmark |
| [planner.ts](src/ai/planner.ts) | Preferences, state transitions, feasibility checks, scoring and daily totals |
| [main.tsx](src/main.tsx) | Hash navigation, theme, draft and saved trip state |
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

## Algorithms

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

**Regenerate** rotates each day's first choice among up to three high-ranking options matching at least as many tags as the top-scored choice. Later stops are recalculated. If the same schedule is found, the app explains how to change the inputs. No itinerary or benchmark result is stored in the algorithm as an answer.

## Budget and time assumptions

| Pace | Daily window from 9 AM | Maximum visits |
| --- | --- | --- |
| Relaxed | 5 hours | 2 |
| Balanced | 7 hours | 3 |
| Adventurous | 10 hours | 5 |

- The budget covers one person for 1–7 days. Reserve ₹350 per day for meals and the destination's nightly estimate for `days − 1` nights.
- A nonzero travel leg takes `ceil(distance × 60 / 24) + 5` minutes, assuming 24 km/h and five minutes of transfer time.
- A leg costs `ceil(distance × 12)` rupees plus the destination attraction's access charge. The base has no access charge. Entry is paid separately.
- The planner converts each graph path distance to integer metres before rounding time and fares. At 24 km/h the speed is 400 metres per minute. This avoids adding an extra minute at floating-point boundaries.
- For example, a simulated 4 km leg takes 15 minutes. With a ₹20 access charge and ₹25 ticket it costs ₹93 before the return journey.
- If no outing fits, the app reports the time issue or the minimum required budget. A partial trip may contain free days. Preferred interests are soft goals, and the dashboard warns if none match.

## Testing

The 18 automated tests run with `npm test`.

- **Shortest paths.** Floyd–Warshall independently computes the distance for each of 121 ordered node pairs on each of 15 destination/base graphs. Both searches are checked against all 1,815 pairs, including identical endpoints. Tests verify reconstructed routes, expansion costs, frontier membership and the heuristic’s admissibility and edge-by-edge consistency.
- **Benchmarks.** An instrumented adjacency list counts the execution of one trace plus 1,000 measured searches per algorithm. The test changes an edge weight and checks that the measured path cost and distance respond. The timing check uses the actual elapsed time, with no target speed or expected winner.
- **Schedules.** The matrix covers five cities, three bases per city, three paces, durations from one to seven days, four interest profiles and four budget cases. For each profile the test computes the minimum using UCS. It checks rejection at ₹1 below the minimum, then checks schedules at the minimum, ₹1,000 above and ₹20,000 above. That gives 5,040 cases, comprising 1,260 expected rejections and 3,780 schedules. For each schedule the test reconstructs distance from edges and independently checks times, fees, the return to base, unique visits and total cost.
- **Edge cases.** Tests cover input validation, an exact daily time limit and an overrun, partial trips, regeneration, disconnected goals, a missing return path and matched versus extra stops. Normal graphs are connected by construction, so the disconnected cases use modified test graphs.

### Browser checks for a demonstration

Use **Saved Trips** to reopen a saved itinerary after refreshing, then check Edit, Regenerate, cancel deletion and confirm deletion. Toggle the theme and refresh. Try an insufficient budget and an empty set of interests. Replay both searches, pause and step, then switch endpoints. Check the mobile navigation and confirm that the printed itinerary includes days other than the active one. These browser checks are separate from the Node tests.

## Limitations and future enhancements

- The graph simulates local connections. Check real travel conditions, prices, access, hours and seasonal closures before travelling. Arrival in the destination, shopping and optional activities are excluded.
- The model has no explicit meal breaks or opening windows. Add verified time windows, transit schedules and rest requirements in a future version.
- Greedy planning is fast and explainable but can miss a better combination. Compare it with backtracking, dynamic programming or a local route improvement method in a larger project.
- Saved trips remain in one browser profile. Clearing site data deletes them. Unsaved drafts last only in the active app session. A future export feature could move trips between devices.
- The five cover images are AI-generated illustrations. The ten additional photographs are locally bundled with [credits and licences](public/images/postcards/credits.txt). See [artwork notes](ARTWORK.md).

## Important viva questions and answers

**1. Where is the AI?** Classical AI appears in state-space search, heuristic ranking and constraint-based planning. The program needs no model training or remote inference.

**2. Why separate search from planning?** Search asks how to get from one known point to another. Planning decides which places to visit and in what order within a budget and time window.

**3. Why use kilometres for both g and h?** Adding minutes or rupees directly to kilometres would give the priority no coherent cost unit. Here both terms measure distance.

**4. What happens if h is always zero?** A* becomes UCS with the same tie handling.

**5. Why can the searches return different routes with the same cost?** Multiple shortest paths can tie. A different expansion order can find a different equal-cost parent chain.

**6. Is the full trip optimal?** Only each searched leg has a shortest-path guarantee in the simulated graph. The planner commits greedily and does not enumerate every permutation.

**7. How is overspending prevented?** Fixed costs are reserved first. Each prospective visit must fit together with its incoming fare, entry and a route back. The committed total is updated after each action.

**8. What is a hard constraint versus a soft preference?** A hard constraint such as the daily time cap must hold. A soft preference such as nature increases the score while allowing alternatives.

**9. Why use a graph instead of a list?** A graph describes connectivity and edge weights. A list of attractions alone cannot describe which intermediate locations a route needs.

**10. How do you verify correctness?** Compare every search with an independent all-pairs algorithm, then recompute schedule totals and check constraints in automated tests.

**11. Why is the heuristic consistent?** The great-circle distance to the goal cannot exceed the great-circle distance to a neighbour plus its distance to the goal. Every simulated edge is at least as long as the corresponding great-circle distance. Hence h(u) ≤ cost(u,v) + h(v), and h(goal) = 0.

**12. How can we tell the comparison is live?** Changing an endpoint reruns both searches. The expansion count comes from the trace, the path follows recorded parent links and a browser timer measures repeated executions. Running the same comparison again may give a different time while keeping the same path.

**13. What happens if a destination cannot be reached?** A search that exhausts its frontier returns an empty path and infinite cost. The planner skips attractions lacking a round trip and reports a problem if none remain.
