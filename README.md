# Innendørs postorientering – app

Denne filen er en kravspesifikasjon og instruks til en AI-kodeassistent (vibekoding). Bygg appen steg for steg etter rekkefølgen under, og stopp for å teste etter hvert steg.

## 1. Formål

En enkel webapp for å arrangere **postplukkorientering innendørs** (f.eks. i skole, kjøpesenter, idrettshall eller kontorbygg).

- Arrangøren oppretter **20 poster** som henges opp på ulike steder i bygget.
- Hver post har en **QR-kode** som arrangøren kan generere og **skrive ut**.
- Deltakere **melder seg på med e-post**.
- Etter at deltakeren har **startet løpet (initiering)**, skanner de QR-kodene med mobilen, og **poeng samles og lagres** i en **mobiltilpasset visning**.

## 2. Brukere og roller

| Rolle | Beskrivelse |
|---|---|
| Deltaker | Melder seg på med e-post, starter løpet, skanner poster, ser poeng. Ingen passord. |
| Arrangør (admin) | Logger inn med passord (fra miljøvariabel). Administrerer poster, skriver ut QR-koder, ser resultatliste. |

## 3. Funksjonelle krav

### 3.1 Poster og QR-koder (admin)
- Hver kampanje (se 3.7) skal ha **nøyaktig 20 poster** (opprettes automatisk når kampanjen opprettes, nummerert 1–20).
- Hver post har: nummer, navn/tittel, beskrivelse av hvor den henger (f.eks. «ved heisen i 2. etasje»), poengverdi (standard 10, kan endres), og en **hemmelig kode** (tilfeldig, minst 16 tegn).
- QR-koden inneholder en URL på formen `https://<domene>/p/<postId>?k=<hemmeligKode>`.
- Admin kan:
  - redigere navn, plassering og poeng for hver post
  - **generere nye koder** for én post eller alle (gamle QR-koder blir ugyldige)
  - **forhåndsvise** QR-koden til hver post
  - **skrive ut** QR-koder: egen utskriftsvisning (`/admin/print`) med CSS for A4, enten 1 post per side (stor) eller 4 per side. Hver lapp viser: postnummer, postnavn, QR-kode og kort tekst «Skann med mobilen».
  - laste ned alle QR-koder som **PDF** og/eller PNG-filer (valgfritt, men ønskelig)
- QR-koder genereres på serveren som SVG eller PNG (f.eks. med biblioteket `qrcode`).

### 3.2 Påmelding via e-post
- Startside (`/`) med skjema: **navn** (valgfritt: lagnavn) og **e-postadresse**.
- Ved innsending:
  1. Valider e-postadressen.
  2. Opprett deltaker i databasen med en tilfeldig, personlig **token** (minst 32 tegn).
  3. Send en **bekreftelses-e-post** med en personlig lenke: `https://<domene>/start/<token>`.
- Samme e-postadresse kan ikke melde seg på to ganger. Ved nytt forsøk sendes lenken på nytt.
- E-post sendes via SMTP (f.eks. `nodemailer`). Innstillinger i `.env`. I utviklingsmodus skal e-post logges til konsollen i stedet for å sendes.
- E-postens tekst på norsk (bokmål). Kort og tydelig, med en stor knapp/lenke «Start løpet».

### 3.3 Initiering (start av løpet)
- Når deltakeren åpner lenken fra e-posten, vises en velkomstside med regler og knappen **«Start løpet»**.
- Ved trykk lagres **starttidspunkt**, og token lagres i en **cookie/localStorage** slik at mobilen er identifisert resten av løpet.
- Poeng kan **kun** registreres for deltakere som har startet løpet. Skanning før start gir en vennlig melding: «Åpne lenken i e-posten din og trykk Start først».
- Løpet kan avsluttes ved at deltakeren trykker «Avslutt» (lagrer sluttid), eller automatisk etter en tidsgrense satt av admin (valgfritt).

### 3.4 Skanning og poeng
- Deltakeren skanner QR-koden med mobilkameraet. Det åpner `/p/<postId>?k=<kode>` i nettleseren.
- Serveren sjekker:
  1. at koden er riktig for posten
  2. at deltakeren er identifisert og har startet løpet (via cookie/token)
  3. at posten **ikke allerede er registrert** for denne deltakeren
- Ved gyldig skanning: lagre registrering (deltaker, post, tidspunkt), legg til poeng og vis en tydelig bekreftelse: «Post 7 registrert! +10 poeng. Totalt 70 poeng».
- Ved dobbeltskanning: vis «Du har allerede tatt denne posten» uten å gi nye poeng.
- Ved ugyldig kode: vis feilmelding.
- Poeng **lagres i databasen** og forsvinner ikke om nettleseren lukkes.

### 3.5 Mobiltilpasset deltakervisning (`/min-side`)
Mobil først (design for 360–430 px bredde), store trykkflater, god kontrast.
- Topp: navn, **totalpoeng** (stort), antall poster funnet (f.eks. «7 / 20»), og løpetid.
- Fremdriftslinje.
- Liste/rutenett over alle 20 poster med status (funnet ✔ / ikke funnet) og poeng per post. Ikke vis hvor ikke-funnede poster henger (med mindre admin har slått på hint).
- Knapp «Skann post» (åpner kameraet via nettleserens QR-leser, valgfritt med `getUserMedia` og et JS-bibliotek for QR-skanning).
- Oppdateres automatisk etter skanning.
- Knapp «Avslutt løpet».

### 3.6 Resultater (admin)
- `/admin/resultater`: toppliste sortert på poeng, deretter kortest tid.
- Viser navn, poeng, antall poster, start-/sluttid. Mulighet for CSV-eksport.
- Admin kan slette en deltaker eller nullstille en registrering.

### 3.7 Kampanjer: opprette, starte og avslutte (admin)

Et arrangement kalles en **kampanje** (f.eks. «Julipostløp 2026»). Alle poster, deltakere og skanninger tilhører én kampanje, slik at appen kan gjenbrukes.

**Status og livssyklus:**

| Status | Betydning | Hva er mulig |
|---|---|---|
| `utkast` | Opprettet, ikke åpnet | Admin redigerer poster og skriver ut QR-koder. Påmelding og skanning er stengt. |
| `pamelding` | Påmelding åpen | Deltakere kan melde seg på og får e-post. Poeng kan ikke registreres ennå. |
| `aktiv` | Løpet pågår | Deltakere kan starte og skanne poster. Påmelding er åpen eller stengt etter innstilling. |
| `avsluttet` | Løpet er over | Ingen nye skanninger eller starter. Resultater er låst og kan eksporteres. |
| `arkivert` | Skjult fra aktive lister | Kun lesing og eksport for admin. |

**Admin kan:**
- opprette ny kampanje (navn, beskrivelse, arrangørnavn, poengverdi per post, tidsgrense per deltaker, om hint vises)
- **starte** kampanjen med én knapp («Åpne påmelding» → «Start løpet»), eller sette **planlagt start- og sluttidspunkt** (f.eks. fredag 10:00–14:00). En enkel bakgrunnsjobb (cron/`setInterval`) bytter status automatisk.
- **avslutte** kampanjen manuelt («Avslutt løpet nå»). Bekreftelsesdialog påkrevd. Ved avslutning:
  1. alle pågående deltakere får sluttid satt automatisk
  2. det sendes (valgfritt) en e-post med resultat og takk
  3. resultatlisten låses
- **pause** kampanjen midlertidig (f.eks. ved brannalarm eller ved feil på en post). Skanninger gir da meldingen «Løpet er midlertidig satt på pause».
- **gjenåpne** en avsluttet kampanje (kun admin, logges)
- **duplisere** en kampanje (kopierer poster med nye hemmelige koder, uten deltakere)
- **nullstille** en kampanje (slette deltakere og skanninger) med dobbel bekreftelse. Anbefal alltid CSV-eksport først.
- Vise tydelig status-merke (badge) øverst i admin-grensesnittet.

**Deltakervisning ved ulike statuser:**
- `utkast`/før start: «Løpet har ikke startet ennå» (med starttidspunkt hvis satt)
- `avsluttet`: «Løpet er avsluttet», og deltakeren ser sin egen sluttpoengsum og plassering

### 3.8 Forebygging av juks

Målet er å gjøre juks vanskelig og synlig, ikke umulig. Innendørs uten GPS kan ikke alt stoppes, så kombiner flere lag:

**Tekniske tiltak (må implementeres):**
1. **Uforutsigbare QR-koder:** hver post har en tilfeldig hemmelig kode (≥16 tegn) i URL-en. Postnumre kan ikke gjettes ved å endre tallet.
2. **Ett poeng per post per deltaker:** `UNIQUE(participant_id, post_id)` i databasen.
3. **Krever startet løp:** ingen poeng uten at deltakeren har trykket «Start løpet» med personlig token.
4. **Kampanjetid:** skanninger utenfor aktiv periode avvises.
5. **Minimumstid mellom skanninger:** innstilling (standard 20 sekunder). Raskere skanning enn dette avvises eller flagges, fordi det er fysisk umulig å nå neste post så raskt.
6. **Rate limiting** per IP og per token på alle skanne- og påmeldingsruter.
7. **E-postbekreftelse:** deltakeren kan ikke starte før token fra e-posten er brukt. Dette hindrer masseregistrering med falske adresser. Vurder også å blokkere engangs-e-postdomener.
8. **Én enhet per deltaker (myk binding):** ved start lagres en enhets-ID (tilfeldig verdi i cookie/localStorage) og et hash av user-agent. Hvis samme token brukes fra en annen enhet midt i løpet, flagges det. Admin kan velge «blokker» eller «kun flagg».
9. **Roterende koder (valgfritt, ekstra sterkt):** QR-koden peker til en URL som er uforandret, men posten krever i tillegg et kort **posttegn/ord** som vises kun fysisk på lappen og må tastes inn (f.eks. 4 sifre). Dette hindrer at noen deler et skjermbilde av QR-koden. Gjør dette til en innstilling per kampanje.
10. **Rekkefølge-sjekk (valgfritt):** kampanjen kan kreve at poster tas i bestemt rekkefølge eller at hver post bare gir poeng om forrige er tatt.
11. **Ingen poengverdier i URL eller klient:** poeng beregnes alltid på serveren.
12. **Revisjonslogg:** alle skanninger lagres med tidspunkt, IP-hash, enhets-ID, resultat (`ok`, `duplikat`, `for_rask`, `feil_kode`, `ikke_startet`, `utenfor_tid`).

**Flagging og gjennomgang (admin):**
- Egen side `/admin/mistenkelige` som lister deltakere med flagg, f.eks.:
  - skanninger med mindre enn minimumstid mellom seg
  - alle poster tatt unormalt raskt totalt
  - samme enhet registrert på flere e-postadresser
  - skanning fra flere enheter på samme token
  - mange mislykkede forsøk
- Admin kan per deltaker: **godkjenne**, **trekke poeng på enkeltposter**, **diskvalifisere** (vises ikke i topplisten, men beholdes i eksport med merknad) eller **slette**.
- Alle admin-handlinger logges (hvem, når, hva).

**Organisatoriske tiltak (nevnes i README og på velkomstsiden):**
- Tydelige regler: «Poster skal skannes på stedet. Deling av QR-bilder eller skjermbilder er ikke tillatt».
- Funksjonærer/vakter i bygget som kan sjekke stikkprøver.
- Fysisk plassering av QR-koder der de ikke er lette å fotografere i forbifarten (f.eks. lavt, bak hjørner), og et tillegg med postkode på lappen (punkt 9).
- Premier trekkes blant de som har fullført, ikke kun høyeste poengsum, hvis det passer.
- Kontrollspørsmål: admin kan legge til et valgfritt spørsmål per post («Hvilken farge har døra?») som må besvares for å få poeng.

### 3.9 Support

**For deltakere:**
- Fast **«Trenger du hjelp?»-knapp** nederst i `/min-side` og på alle skanne-/feilsider.
- Hjelpesiden `/hjelp` inneholder:
  - korte svar på vanlige spørsmål (FAQ): «Jeg fikk ikke e-posten», «QR-koden skanner ikke», «Jeg mistet siden», «Jeg skannet feil post», «Poengene mine mangler», «Kan jeg bytte telefon?»
  - **kontaktskjema** (navn, e-post, melding, valgfri postnummer). Token og siste skanninger legges automatisk ved for admin, hvis deltakeren er innlogget.
  - kontaktinfo som settes av admin: support-e-post og telefon (eller SMS-/WhatsApp-nummer) som kan brukes under arrangementet
  - mulighet for å **få tilsendt startlenken på nytt** med e-postadressen (svar er alltid likt for å ikke avsløre hvem som er påmeldt)
- **Bytte telefon:** deltakeren ber om ny lenke på e-post. Når den åpnes, flyttes enhetsbindingen til den nye enheten og den gamle logges ut. Poeng beholdes.
- Feilmeldinger skal alltid si hva deltakeren kan gjøre videre og ha lenke til `/hjelp`.

**For arrangør:**
- `/admin/support` viser innkomne henvendelser i en enkel saksliste (status: `ny`, `under behandling`, `løst`), med deltaker, melding, tidspunkt og lenke til deltakerens skanninglogg.
- Admin kan svare via e-post fra appen eller bare markere som løst.
- **Manuelle justeringer:** admin kan legge til eller fjerne en skanning manuelt (med begrunnelse som logges), f.eks. hvis QR-koden var ødelagt eller hvis en post manglet fysisk.
- **Poststatus:** admin kan merke en post som «ute av drift». Posten gir da ikke poeng, og den teller ikke med i «x / 20», slik at ingen taper på at en lapp er revet ned.
- **Admin-sjekkliste** (`/admin/sjekkliste`) før start: alle 20 QR-koder skrevet ut, test-skanning gjort på alle poster, e-post testet, support-kontakt fylt ut, tidspunkt satt.
- **Dagen-av-visning:** enkel oversikt med antall påmeldte, startet, pågående og avsluttet, antall skanninger siste 10 minutter, og åpne supportsaker. Oppdateres automatisk hvert 15. sekund.
- Ansvarlig for support (kontaktperson) og eventuelle tider settes i kampanjeinnstillingene og vises for deltakerne.

## 4. Ikke-funksjonelle krav

- **Språk i grensesnittet:** norsk bokmål.
- **Enkelhet:** få avhengigheter, enkel å kjøre lokalt og å deploye.
- **Sikkerhet:**
  - Hemmelige koder og tokens genereres med kryptografisk tilfeldighet.
  - Admin beskyttet med passord (`ADMIN_PASSWORD` i `.env`) og sesjonscookie.
  - Rate limiting på påmelding og skanning.
  - Ingen persondata utover navn og e-post. Vis kort personvernmelding på startsiden.
- **Tilgjengelighet:** semantisk HTML, tilstrekkelig kontrast, fungerer uten at brukeren må lage konto.
- **Ytelse:** skal håndtere minst 200 samtidige deltakere.

## 5. Foreslått teknisk stack

Velg det enkleste som oppfyller kravene. Forslag:

- **Backend:** Node.js + Express (eller Python + FastAPI/Flask)
- **Database:** SQLite (via `better-sqlite3`) – én fil, enkelt å sikkerhetskopiere
- **Frontend:** server-rendret HTML (EJS/Jinja) med litt vanilla JavaScript, eller lett React/Vite. Mobil først, f.eks. med enkel egen CSS.
- **QR:** `qrcode` (Node) eller `qrcode`/`segno` (Python)
- **PDF (valgfritt):** `pdfkit` / `reportlab`, eller bruk utskriftsvisning i nettleser («Skriv ut → Lagre som PDF»)
- **E-post:** `nodemailer` med SMTP
- **QR-skanning i nettleser (valgfritt):** `html5-qrcode` eller `jsQR`

## 6. Datamodell (forslag)

```
campaigns
  id                 INTEGER PK
  name               TEXT
  description        TEXT
  status             TEXT   -- utkast | pamelding | aktiv | pause | avsluttet | arkivert
  starts_at          DATETIME NULL   -- planlagt start
  ends_at            DATETIME NULL   -- planlagt slutt
  time_limit_min     INTEGER NULL    -- maks tid per deltaker
  min_scan_gap_sec   INTEGER DEFAULT 20
  require_post_code  BOOLEAN DEFAULT 0
  require_order      BOOLEAN DEFAULT 0
  device_binding     TEXT DEFAULT 'flag'  -- flag | block | off
  show_hints         BOOLEAN DEFAULT 0
  support_email      TEXT
  support_phone      TEXT
  created_at         DATETIME

posts
  id            INTEGER PK
  campaign_id   INTEGER FK
  number        INTEGER (1–20)
  title         TEXT
  location_hint TEXT
  points        INTEGER DEFAULT 10
  secret        TEXT   -- hemmelig kode i QR-URL
  post_code     TEXT NULL   -- kort kode på lappen (valgfritt)
  question      TEXT NULL
  answer        TEXT NULL
  out_of_order  BOOLEAN DEFAULT 0

participants
  id            INTEGER PK
  campaign_id   INTEGER FK
  name          TEXT
  email         TEXT
  token         TEXT UNIQUE
  email_verified_at DATETIME NULL
  device_id     TEXT NULL
  ua_hash       TEXT NULL
  started_at    DATETIME NULL
  finished_at   DATETIME NULL
  status        TEXT DEFAULT 'ok'   -- ok | flagget | diskvalifisert
  created_at    DATETIME
  UNIQUE(campaign_id, email)

scans
  id              INTEGER PK
  participant_id  INTEGER FK
  post_id         INTEGER FK
  points          INTEGER
  scanned_at      DATETIME
  UNIQUE(participant_id, post_id)

scan_log               -- revisjonslogg, alle forsøk
  id              INTEGER PK
  participant_id  INTEGER NULL
  post_id         INTEGER NULL
  result          TEXT   -- ok | duplikat | for_rask | feil_kode | ikke_startet | utenfor_tid | pause
  ip_hash         TEXT
  device_id       TEXT
  created_at      DATETIME

support_tickets
  id              INTEGER PK
  campaign_id     INTEGER FK
  participant_id  INTEGER NULL
  name            TEXT
  email           TEXT
  message         TEXT
  status          TEXT DEFAULT 'ny'   -- ny | under_behandling | løst
  created_at      DATETIME

admin_log
  id          INTEGER PK
  action      TEXT
  details     TEXT
  created_at  DATETIME
```

## 7. Ruter (forslag)

| Metode | Rute | Beskrivelse |
|---|---|---|
| GET | `/` | Påmeldingsside |
| POST | `/pamelding` | Opprett deltaker og send e-post |
| GET | `/start/:token` | Velkomst og «Start løpet» |
| POST | `/start/:token` | Registrer start, sett cookie |
| GET | `/p/:postId?k=...` | Registrer poeng for post |
| GET | `/min-side` | Mobilvisning med poeng og poster |
| POST | `/avslutt` | Avslutt løpet |
| GET | `/admin` | Innlogging / oversikt |
| GET | `/admin/poster` | Rediger poster |
| GET | `/admin/qr/:postId.svg` | QR-kode for én post |
| GET | `/admin/print` | Utskriftsvisning av alle 20 QR-koder |
| GET | `/admin/resultater` | Resultatliste |
| GET | `/admin/resultater.csv` | CSV-eksport |
| GET | `/admin/kampanjer` | Liste over kampanjer |
| POST | `/admin/kampanjer` | Opprett kampanje |
| POST | `/admin/kampanjer/:id/status` | Start, pause, avslutt, gjenåpne, arkiver (med bekreftelse) |
| POST | `/admin/kampanjer/:id/dupliser` | Dupliser kampanje |
| POST | `/admin/kampanjer/:id/nullstill` | Nullstill kampanje (dobbel bekreftelse) |
| GET | `/admin/sjekkliste` | Sjekkliste før start |
| GET | `/admin/dashboard` | Dagen-av-visning med live tall |
| GET | `/admin/mistenkelige` | Flaggede deltakere og skanninger |
| POST | `/admin/deltaker/:id/handling` | Godkjenn, trekk poeng, diskvalifiser, slett |
| POST | `/admin/skanning` | Legg til/fjern skanning manuelt (logges) |
| GET | `/admin/support` | Supportsaker |
| POST | `/admin/support/:id` | Svar eller endre status |
| GET | `/hjelp` | FAQ og kontaktskjema |
| POST | `/hjelp` | Send supporthenvendelse |
| POST | `/ny-lenke` | Be om ny startlenke på e-post (bytte telefon, mistet lenke) |

## 8. Miljøvariabler (`.env.example`)

```
PORT=3000
BASE_URL=http://localhost:3000
ADMIN_PASSWORD=endre-meg
SESSION_SECRET=lang-tilfeldig-streng
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM="Postorientering <no-reply@example.com>"
```

`BASE_URL` brukes til å bygge lenker i QR-koder og e-poster. QR-koder må skrives ut på nytt dersom den endres.

## 9. Byggerekkefølge (til AI-assistenten)

1. **Prosjektoppsett:** mappestruktur, avhengigheter, `.env.example`, databaseoppsett og seeding av 20 poster.
2. **Admin:** innlogging, redigering av poster.
3. **QR-generering og utskrift:** enkeltvis visning, `/admin/print` med A4-layout, valgfri PDF.
4. **Påmelding:** skjema, lagring, e-post (konsoll i dev).
5. **Initiering:** startside, starttidspunkt, cookie.
6. **Skanning:** `/p/:postId`, validering, poeng, dobbeltskanning.
7. **Mobilvisning:** `/min-side` med poeng, fremdrift og postliste.
8. **Resultater:** toppliste og CSV.
9. **Kampanjer:** statusmaskin (utkast → påmelding → aktiv → pause → avsluttet → arkivert), manuell og planlagt start/slutt, dupliser og nullstill.
10. **Juksforebygging:** minimumstid mellom skanninger, enhetsbinding, e-postbekreftelse, valgfri postkode og kontrollspørsmål, `scan_log`, siden `/admin/mistenkelige`.
11. **Support:** `/hjelp` med FAQ og kontaktskjema, «ny lenke»-flyt, `/admin/support`, manuelle justeringer, post «ute av drift», sjekkliste og dashboard.
12. **Polering:** feilmeldinger på norsk, rate limiting, mobiltesting, README for drift.

Etter hvert steg: forklar kort hva som er laget, og hvordan det testes.

## 10. Akseptansekriterier

- [ ] 20 poster finnes og kan redigeres av admin.
- [ ] Alle 20 QR-koder kan vises og **skrives ut** på A4, og skanning åpner riktig post.
- [ ] Deltaker kan melde seg på med e-post og får en personlig startlenke.
- [ ] Poeng gis **ikke** før løpet er startet.
- [ ] Hver post gir poeng bare én gang per deltaker.
- [ ] Poeng og poster huskes etter at nettleseren lukkes og åpnes igjen.
- [ ] `/min-side` er lettlest og brukbar på en 360 px bred skjerm.
- [ ] Admin ser resultatliste og kan eksportere CSV.
- [ ] Feil QR-kode eller manglende start gir tydelige, norske feilmeldinger.
- [ ] Admin kan opprette en kampanje og **starte** den manuelt eller med planlagt tidspunkt.
- [ ] Admin kan **pause** og **avslutte** en kampanje. Etter avslutning gir ingen skanning poeng, og resultatene er låst.
- [ ] Skanning raskere enn minimumstiden avvises eller flagges, og havner i `/admin/mistenkelige`.
- [ ] En token brukt fra to ulike enheter blir flagget (eller blokkert etter innstilling).
- [ ] Admin kan diskvalifisere en deltaker og trekke poeng, og handlingen logges.
- [ ] Deltaker kan sende supporthenvendelse og få ny startlenke på e-post. Admin ser henvendelsen i `/admin/support`.
- [ ] Admin kan merke en post som ute av drift uten at deltakere mister poeng.
- [ ] Alle skanneforsøk (også mislykkede) finnes i `scan_log`.

## 11. Utenfor omfang (første versjon)

- Betaling, konto med passord for deltakere, push-varsler
- Lagkonkurranser med flere enheter per lag
- Posisjonering (GPS/Bluetooth) innendørs
- Flerspråklig grensesnitt

## 12. Kjøring (fylles ut av AI-assistenten når appen er bygget)

```
# Installasjon
# Kopier .env.example til .env og fyll ut
# Start
# Åpne http://localhost:3000
# Admin: http://localhost:3000/admin
```
