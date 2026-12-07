# Data provenance

Every layer and number in VISOR is **real**, **simulated** or **illustrative**. This file says where the real data come from, when they were read, under which terms, and how they were processed. The same information, in shorter form, is in the *Data provenance* dialog of the panel.

Real data were read on **7 December 2026**, the same day the simulated clock starts. They are a snapshot: nothing in this repository updates by itself.

## Real data

### Data centres in Brazil — `inventario.json`

- **Source:** [PeeringDB](https://www.peeringdb.com/), an open registry of interconnection facilities. Public API, facilities with country = BR. Read on 7 December 2026; the latest record update was 4 December 2026.
- **Terms:** PeeringDB's Acceptable Use Policy allows research use and does not allow bulk redistribution. This repository therefore holds **only counts per municipality and per state**. It holds no facility names, addresses, operators or record identifiers.
- **What it shows:** 370 facilities in 111 municipalities and 26 of the 27 federative units; 321 records declared coordinates.
- **Processing:**
  - City and state fields were cleaned in 26 records, with 27 adjustments: state inferred from postcode or name (20), state written in full (3), state corrected from the city name (1), city name standardised (2), city inferred from postcode (1).
  - The ring of each municipality sits at the mean of the coordinates declared there. Three coordinates more than 40 km from the others in the same municipality were left out of the mean.
  - Eight municipalities had no declared coordinates; their ring sits on the town centre and is flagged as approximate.
  - Population was joined from the IBGE 2022 Census.
- **Limits:** registration is voluntary and self-declared. The registry lists sites that host network interconnection, so many enterprise and government computer rooms are missing. It counts buildings, not power.

### Official counts and grid demand (cited in the panel, not drawn on the map)

- **NIC.br / Cetic.br**, [Panorama Setorial da Internet, year 17, no. 4](https://www.cgi.br/media/docs/publicacoes/6/pt-br/20251209175312/psi-a17-n4-data_centers_no_brasil.pdf) (November 2025): 465 potentially private data centres plus 89 public bodies with their own network; five sources consulted in May–June 2025. The study states that no universal public registry identifies data centres in Brazil.
- **Anatel**, [White Paper on data centres](https://www.gov.br/anatel/pt-br/assuntos/noticias/anatel-lanca-white-paper-sobre-o-papel-estrategico-dos-data-centers-no-ecossistema-digital-brasileiro/white-paper.pdf/@@download/file) (2025): 196 data centres; a national data-centre dashboard is planned.
- **EPE**, [grid planning note](https://www.epe.gov.br/pt/imprensa/noticias/redata-epe-acelera-planejamento-da-rede-para-suportar-crescimento-recorde-de-data-centers): data-centre projects in the federal connection process rose from 19.8 GW (September 2025) to 26.2 GW (November 2025).
- **ONS**, as reported by the trade press: in February 2026, 38 data-centre access requests to the bulk grid, about 7,040 MW, 20 of them in São Paulo with 3,914 MW ([report](https://agenciainfra.com/blog/ons-recebe-43-pedidos-de-acesso-a-rede-basica-maioria-de-data-centers/)); in October 2026, the first competitive allocation gave 228 MW in São Paulo to three data-centre projects, with seven projects and 451 MW of qualified demand competing ([report](https://eixos.com.br/energia-eletrica/data-centers-levam-228-mw-na-primeira-disputa-por-acesso-a-rede-de-transmissao/)).

### Cases under public scrutiny — in the script (`src/js/07-inventory.js`)

- **What it shows:** public facts about announced projects that are being questioned in public, on the map (a diamond) and in state cards. No company or project names.
- **Belém (PA):** civil inquiry by the Pará State Prosecutor's Office into an announced AI data centre, with its announced capacity (7.5 MW at first, up to 100 MW) and planned completion (second quarter of 2027) ([Estado do Pará Online, 17 Aug 2026](https://estadodoparaonline.com/mppa-abre-inquerito-para-apurar-possiveis-impactos-de-data-center-em-belem/)); the prosecutor's statement on licensing requests in a [2026 TV report](https://www.youtube.com/watch?v=d4dJe7QEvQw). The position is approximate: the port area named in the inquiry.
- **Pernambuco:** the environmental agency's first data-centre licence (installation licence, May 2026) and the developer's cancellation request of 10 Nov 2026, and the state prosecutor's public hearing of 11 Nov 2026 ([Marco Zero Conteúdo, 14 Nov 2026](https://marcozero.org/empresa-desiste-de-instalar-o-primeiro-data-center-de-grande-escala-de-pernambuco/)); the state's 90-day study of its digital infrastructure ([Jamildo, 12 Oct 2026](https://jamildo.com/economia/pernambuco-lanca-estudo-para-avaliar-capacidade-digital-e-atracao-de-empresas-de-data-centers-no-estado.html)); 29 of 99 monitored reservoirs below 10% of capacity on 6 Nov 2026 ([Diário de Pernambuco, 9 Nov 2026](https://www.diariodepernambuco.com.br/vida-urbana/2026/11/11728677-pernambuco-tem-29-reservatorios-em-situacao-de-colapso-aponta-monitoramento-da-apac.html)).
- **Limits:** a case shows public facts at a date, not a judgement on the project.

### Transmission grid, load and generation — `contexto.json`, key `ons`

- **Source:** [ONS open data](https://registry.opendata.aws/ons-opendata-portal/) (Operador Nacional do Sistema Elétrico), files read on 7 December 2026.
- **Licence:** [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Credit: ONS, Dados Abertos. The data were changed as described below.
- **What it shows:** 833 substations and 1,800 transmission lines of 230 kV and above; mean monthly load per subsystem over 12 months (October 2025 to September 2026); generation capacity in operation per state and source.
- **Processing:** a substation is a position, rounded to two decimal places, with at least one bus of 230 kV or more; its class is the highest voltage there. Each active line is joined to its two end substations by bus number, reduced to those two ends and its voltage, and drawn as a straight segment; lines with no bus number at one end, or with both ends on the same position, are left out. **Substation and line names are removed**, because some carry company names. The latest month of load published is September 2026. The direction of the animated flow on the map is illustrative.

### Reservoirs in Ceará — `contexto.json`, key `acudes`

- **Source:** [Ceará Hydrological Portal](https://www.hidro.ce.gov.br/) (FUNCEME and COGERH). Read on 7 December 2026. Each reservoir shows its latest reading: 129 are dated 4 December 2026, 7 are dated 3 December and 8 are older.
- **What it shows:** name, municipality, river basin region, position, capacity, stored volume and share of capacity of 144 monitored reservoirs. Names are kept as written in the source.

### Population — `contexto.json`, key `populacao`

- **Source:** [IBGE, 2022 Population Census, table 4714](https://servicodados.ibge.gov.br/api/v3/agregados/4714/metadados) (resident population). Read on 4 December 2026; the 27 federative units and a sample of municipalities were checked again on 7 December 2026, with no change.
- **What it shows:** the 27 federative units and the municipalities that appear in cards and rings.

### Groundwater network — `contexto.json`, key `rimas`

- **Source:** [RIMAS](https://rimasweb.sgb.gov.br/layout/), the groundwater monitoring network of the Geological Survey of Brazil (SGB); aquifers monitored in Ceará from the [SGB Fortaleza portfolio](https://sgb.gov.br/documents/d/guest/portfolio_fortaleza).
- **What it shows:** network totals only (508 wells in 269 municipalities), read on 7 December 2026. Well positions were not extracted.

### Map outlines — `malhas.json`

- **Sources:** IBGE state boundaries and municipal boundaries of Ceará, taken from the public copies *geodata-br-states* and *geodata-br*; ANA river basin regions (SNIRH), generalised outline.
- **Processing:** simplified for the web and stored as integers. The colouring of states by electricity subsystem is an approximation by state.

## Proposal

The calendar **From pilot to scale** in the National inventory is what the Right to Grow proposal asks for, labelled **proposal**; it is not data: decree in Ceará by April 2027, a consultative 2027 with a shadow test at one campus, binding from 2028 with Pernambuco as the second state, other states in 2029–2030 and federal criteria from 2031 if the tests pass. Its costs are the team's estimate at 2026 prices.

VISOR is a monitoring panel: it shows no forecasts. Connection requests, cited in the National inventory, are real figures and are never added to what is measured.

## Simulated for the pilot

Generated inside the script (`src/js/01-data.js` and `src/js/02-sources.js`); there is no data file.

- **The 21 monitored sites:** names, load, water, PUE, cases, alerts and requests for new stages. No site matches a real facility. Sites have neutral names and sit away from the projects in public cases.
- **Quadrant sensors and residents' reports:** utility meter, observation well, noise, air and weather station. Wet-bulb temperature uses the Stull (2011) formula.
- **Inventory and public log:** sub-meters, the daily copy and its fingerprint. Fingerprints are pseudo-random strings, not real hashes. The log follows the Certificate Transparency model (RFC 6962).
- **Satellite passes and readings:** simulated. The satellites' specifications are real: Landsat 8 and 9 (thermal band at 100 m, a pass every 8 days with both), Sentinel-2 (10 m, 5 days), Sentinel-1 (radar, 6 days) and CBERS-4A (2 m panchromatic, 31 days). Heat reference: [Marinoni et al., 2026 preprint](https://arxiv.org/abs/2603.20897).
- **The date in the header** is simulated too. It starts on 7 December 2026, the day the real data were read, and moves only the simulated sites.

## Illustrative

Renewable plants, submarine cables, water-stress areas and heat halos have approximate positions that explain why sites cluster where they do. They enter no calculation.

## File formats

Keys are in Portuguese, like the code.

### `inventario.json`

| Key | Meaning |
|---|---|
| `lido_em`, `ultima_atualizacao` | Date read; latest record update in the registry. |
| `total`, `com_coordenadas`, `municipios_n`, `ufs_n`, `atualizados_2026` | 370 facilities; 321 with coordinates; 111 municipalities; 26 federative units; 70 records updated in 2026. |
| `redes`, `com_ix`, `declarado`, `por_ano` | Facilities with networks present; hosting an internet exchange; optional fields declared; records created per year. |
| `tratamento` | The processing described above. |
| `municipios` | One row per municipality, in the order of `colunas`: municipality, state, facilities, latitude, longitude, network presences, facilities hosting an internet exchange, transport carriers, population (2022), approximate-position flag, year of the first record. |
| `ufs` | Per state: facilities, municipalities, network presences, facilities hosting an internet exchange. |

### `contexto.json`

| Key | Meaning |
|---|---|
| `ons.sit` | Substations, 7 characters each: longitude as (lon + 75) × 100 and latitude as (lat + 35) × 100, three base-36 digits each, then a voltage class (`2` = 230 kV, `3` = 345 to 440 kV, `5` = 500 kV or more). |
| `ons.lin` | Lines, 5 characters each: the indices of the two end substations, two base-36 digits each, then a voltage code (`2` 230 kV, `3` 345 kV, `4` 440 kV, `5` 500 kV, `6` 525 kV, `7` 765 kV, `c` ±600 kV direct current, `d` ±800 kV direct current). |
| `ons.carga` | Per subsystem (N, NE, SE, S): 12-month mean and latest month, in average MW, with the first and last month. |
| `ons.capacidade` | Per state: MW in operation by source (`hid` hydro, `ter` thermal, `eol` wind, `sol` solar, `nuc` nuclear). `PY` is the Paraguayan side of a binational hydro plant, as listed in the source. |
| `ons.proxima` | For each simulated site: voltage (kV) of the nearest real substation, distance in km, and its position. |
| `acudes` | One row per reservoir: name, municipality, river basin region, longitude, latitude, capacity (hm³), volume (hm³), share of capacity (%), reading date, flag. |
| `populacao` | `estados` by state code; `municipios` by `name|state`. |
| `rimas` | Network totals and the aquifers monitored in Ceará. |

### `malhas.json`

`escala` is 1000: coordinates are degrees × 1000, as integers. Each ring is a flat list `[lon, lat, dlon, dlat, …]`: the first pair is absolute and the following pairs are differences from the previous point. `brasil` holds the country outline; `estados` rows are `[state code, name, rings]`; `municipios` rows are `[IBGE code, name, rings]` for the 184 municipalities of Ceará; `regioes` rows are `[ANA letter, name, rings]` for the twelve river basin regions.

## Refreshing the real data

There is no automatic update, by design: each number in the panel says when it was read. To refresh, read the sources again, rebuild the three JSON files in the formats above, and update the dates in the *Data provenance* dialog (`src/body.html`), in the header button and in this file.
