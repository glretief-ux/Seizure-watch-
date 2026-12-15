# How the Seizure Watch risk score works

Each event gets 0 to 100 points from five dimensions. Every dimension has a cap, so no single factor decides the result. Seizure weight is worth at most 10 points. The score is built from phrases in the reports. It is a lead for a closer look, not proof, and it never rates a person or a nationality.

| Dimension (cap) | Indicator | Points |
|---|---|---|
| Method (30) | Advanced concealment (false compartments, impregnation, hull attachments) | 15 |
| | Hidden in legitimate cargo or a cover load | 10 |
| | False declaration or no permit | 8 |
| | Shipping container | 5 |
| Network (30) | Insider at a port, airport or customs | 15 |
| | Organised network | 10 |
| | Same vessel or container in another seizure | 10 |
| | Front or new company | 8 |
| | More than one drug | 5 |
| | Intelligence-led find | 5 |
| Route (20) | Three or more countries, or a named transit country | 15 |
| | Emerging corridor (first seen in the last 60 days) | 5 |
| | Transhipment or free zone | 5 |
| | Route change or diversion | 5 |
| Scale (10) | Very large for its type (per-commodity threshold, e.g. cocaine 500 kg) | 10 |
| Commodity (10) | Tier 1 goods (cocaine, heroin, methamphetamine, NSA, firearms, explosives, ivory, rhino horn, pangolin, big cat parts) | 10 |
| | Tier 2 (everything else) | 5 |
| | Tier 3 (cigarettes) | 0 |

**Bands.** High is 50 or more, Medium is 25 or more, Low is below 25. High also needs signs in at least two of method, network and route; Medium needs at least one. Otherwise the event drops one band, so scale and commodity can never lift an event on their own.

**Watchlist.** A vessel, container or term in `risk.watchlist` in `config.yaml` forces an event to High.

**Repeat vessel or container.** Fires only when a vessel name or container number is recorded and appears in two or more events. Before 15 Dec 2026 an empty container field was read as the text "nan", so nearly every event carried this flag (21,374 of 21,382) and High and Medium were inflated. After the fix: High 6.6% to 3.3%, Medium 42% to 18%, Low 51% to 79%, and the flag is on 36 events.

**Missing data.** Unknown origin, destination, concealment or quantity is listed as a data gap and never scored as risk. Only 2.6% of events name both origin and destination, so route points are under-counted and a Low score can mean "not enough reported".

All values live in `config.yaml` under `risk:` and can be tuned.
