# Innendørs postorientering – app

Denne filen er en kravspesifikasjon og instruks til en AI-kodeassistent (vibekoding). Bygg appen steg for steg etter rekkefølgen under, og stopp for å teste etter hvert steg.

## Prototype

Åpne `index.html` i en nettleser for å prøve den norske, mobiltilpassede demoen. Bytt mellom deltaker og arrangør med rolleknappen. Deltakeren kan prøve påmelding, start, simulert skanning, avslutning og support; arrangøren kan følge resultater, håndtere support, sette poster ute av drift og pause eller avslutte løpet. «Nullstill demo» i arrangøroversikten gjenoppretter eksempeldataene.

Nye deltakere får en introduksjon, registrerer e-post og valgfritt navn, og leser reglene før de starter. Eksisterende demodeltakere beholder fremgangen sin; bruk «Prøv påmelding på nytt» eller «Nullstill demo» for å se introduksjonen igjen.

Dette er kun en klientsideprototype, ikke den ferdige appen beskrevet nedenfor. Data lagres i nettleserens `localStorage` og deles ikke mellom enheter eller nettlesere. QR-skanning og -utskrift, innlogging, server, database, sikker identifisering og jukseforebygging er ikke implementert. Ikke bruk ekte personopplysninger i demoen.

## 1. Formål

En enkel webapp for å arrangere **postplukkorientering innendørs** (f.eks. i skole, kjøpesenter, idrettshall eller kontorbygg).

- Arrangøren oppretter ** antall poster** som henges opp på ulike steder i bygget.
- Hver post har en **QR-kode** som arrangøren kan generere og **skrive ut**.
- Deltakere registrerer e-postadresse, men trenger ikke konto, brukernavn eller passord. `browserId` identifiserer dem under konkurransen.
- Etter at deltakeren har **startet løpet (initiering)**, skanner de QR-kodene med mobilen, og **poeng samles og lagres** i en **mobiltilpasset visning**.

## 2. Brukere og roller

| Rolle | Beskrivelse |
|---|---|
| Deltaker | Melder seg på med e-post, starter løpet, skanner poster, ser poeng. Ingen passord. |
| Arrangør (admin) | Administrerer poster, skriver ut QR-koder, ser resultatliste. |

## 3. Funksjonelle krav

### 3.1 Poster og QR-koder (admin)
- Når en kampanje (se 3.7) opprettes, velger admin et positivt antall poster. Postene opprettes automatisk og nummereres fra 1 til valgt antall.
- Hver post har: nummer, navn/tittel, beskrivelse av hvor den henger (f.eks. «ved heisen i 2. etasje»), poengverdi (standard 10, kan endres), og en **hemmelig kode** (tilfeldig, minst 16 tegn).
- QR-koden inneholder en URL på formen `https://<domene>/p/<postId>?k=<hemmeligKode>`.
- Admin kan:
  - redigere navn, plassering og poeng for hver post
  - **generere nye koder** for én post eller alle (gamle QR-koder blir ugyldige)
  - **forhåndsvise** QR-koden til hver post
  - **skrive ut** QR-koder: egen utskriftsvisning (`/admin/print`) med CSS for A4, enten 1 post per side (stor) eller 4 per side. Hver lapp viser: postnummer, postnavn, QR-kode og kort tekst «Skann med mobilen».
  - laste ned alle QR-koder som **PDF** og/eller PNG-filer (valgfritt, men ønskelig)
- QR-koder genereres på serveren som SVG eller PNG (f.eks. med biblioteket `qrcode`).

### 3.2 Identifisering av deltaker
- Startside (`/`) har et registreringsskjema med obligatorisk e-postadresse og valgfritt navn/lagnavn. Valider e-postadressen syntaktisk, men ikke krev at den bekreftes.
- Opprett deltakerposten for aktiv kampanje med e-postadressen og en unik, tilfeldig `browserId`. `browserId` opprettes av serveren første gang siden åpnes og settes i en vedvarende cookie med `HttpOnly`, `Secure` og `SameSite`-beskyttelse. Bruk `browserId` for å identifisere deltakeren gjennom konkurransen.
- E-postadresse skal være unik per kampanje. Deltakeren trenger ikke brukernavn eller passord og skal ikke måtte bekrefte e-postadressen.
- Vanlige brukere skal ikke motta e-post fra appen. Dette gjelder blant annet påmelding, startlenke, resultat, support og telefonbytte.
- Hvis nettleserdata slettes eller deltakeren bytter nettleser/enhet, kan identiteten ikke automatisk gjenopprettes; vis dette tydelig på hjelpesiden.

### 3.3 Initiering (start av løpet)
- Når deltakeren åpner appen, vises en velkomstside med regler og knappen **«Start løpet»**.
- Ved trykk lagres **starttidspunkt** for deltakeren knyttet til `browserId`. `browserId` sendes sikkert med forespørsler slik at deltakeren er identifisert resten av løpet.
- Poeng kan **kun** registreres for deltakere som har startet løpet. Skanning før start gir en vennlig melding: «Åpne denne siden og trykk Start først».
- Løpet kan avsluttes ved at deltakeren trykker «Avslutt» (lagrer sluttid), eller automatisk etter en tidsgrense satt av admin (valgfritt).

### 3.4 Skanning og poeng
- Deltakeren skanner QR-koden med mobilkameraet. Det åpner `/p/<postId>?k=<kode>` i nettleseren.
- Serveren sjekker:
  1. at koden er riktig for posten
  2. at deltakeren er identifisert og har startet løpet (via `browserId` i sikker cookie)
  3. at posten **ikke allerede er registrert** for denne deltakeren
- Ved gyldig skanning: lagre registrering (deltaker, post, tidspunkt), legg til poeng og vis en tydelig bekreftelse: «Post 7 registrert! +10 poeng. Totalt 70 poeng».
- Ved dobbeltskanning: vis «Du har allerede tatt denne posten» uten å gi nye poeng.
- Ved ugyldig kode: vis feilmelding.
- Poeng **lagres i databasen** og forsvinner ikke om nettleseren lukkes.

### 3.5 Mobiltilpasset deltakervisning (`/min-side`)
Mobil først (design for 360–430 px bredde), store trykkflater, god kontrast.
- Topp: navn, **totalpoeng** (stort), antall poster funnet (f.eks. «7 / 12»), og løpetid.
- Fremdriftslinje.
- Liste/rutenett over kampanjens poster med status (funnet ✔ / ikke funnet) og poeng per post. Ikke vis hvor ikke-funnede poster henger (med mindre admin har slått på hint).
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
| `pamelding` | Påmelding åpen | Deltakere kan registrere seg med e-postadresse. Poeng kan ikke registreres ennå. |
| `aktiv` | Løpet pågår | Deltakere kan starte og skanne poster. Påmelding er åpen eller stengt etter innstilling. |
| `avsluttet` | Løpet er over | Ingen nye skanninger eller starter. Resultater er låst og kan eksporteres. |
| `arkivert` | Skjult fra aktive lister | Kun lesing og eksport for admin. |

**Admin kan:**
- opprette ny kampanje (navn, beskrivelse, arrangørnavn, **antall poster**, poengverdi per post, tidsgrense per deltaker, om hint vises). Antall poster må være et positivt heltall og brukes til automatisk opprettelse og nummerering av postene.
- **starte** kampanjen med én knapp («Åpne påmelding» → «Start løpet»), eller sette **planlagt start- og sluttidspunkt** (f.eks. fredag 10:00–14:00). En enkel bakgrunnsjobb (cron/`setInterval`) bytter status automatisk.
- **avslutte** kampanjen manuelt («Avslutt løpet nå»). Bekreftelsesdialog påkrevd. Ved avslutning:
  1. alle pågående deltakere får sluttid satt automatisk
  2. vanlige deltakere får ingen e-post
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
3. **Krever startet løp:** ingen poeng uten at deltakeren har trykket «Start løpet» i nettleseren som er knyttet til `browserId`.
4. **Kampanjetid:** skanninger utenfor aktiv periode avvises.
5. **Minimumstid mellom skanninger:** innstilling (standard 20 sekunder). Raskere skanning enn dette avvises eller flagges, fordi det er fysisk umulig å nå neste post så raskt.
6. **Rate limiting** per IP og per `browserId` på alle identifiserings- og skanneruter.
7. **Én nettleser per deltaker:** `browserId` opprettes tilfeldig og lagres i en sikker cookie. Hvis deltakeren bruker en annen nettleser eller enhet, kan den ikke automatisk knyttes til den opprinnelige deltakeren.
8. **Enhetskontroll (valgfritt):** ved start lagres også et hash av user-agent. Uoverensstemmelser kan flagges, og admin kan velge «blokker» eller «kun flagg».
9. **Roterende koder (valgfritt, ekstra sterkt):** QR-koden peker til en URL som er uforandret, men posten krever i tillegg et kort **posttegn/ord** som vises kun fysisk på lappen og må tastes inn (f.eks. 4 sifre). Dette hindrer at noen deler et skjermbilde av QR-koden. Gjør dette til en innstilling per kampanje.
10. **Rekkefølge-sjekk (valgfritt):** kampanjen kan kreve at poster tas i bestemt rekkefølge eller at hver post bare gir poeng om forrige er tatt.
11. **Ingen poengverdier i URL eller klient:** poeng beregnes alltid på serveren.
12. **Revisjonslogg:** alle skanninger lagres med tidspunkt, IP-hash, enhets-ID, resultat (`ok`, `duplikat`, `for_rask`, `feil_kode`, `ikke_startet`, `utenfor_tid`).

**Flagging og gjennomgang (admin):**
- Egen side `/admin/mistenkelige` som lister deltakere med flagg, f.eks.:
  - skanninger med mindre enn minimumstid mellom seg
  - alle poster tatt unormalt raskt totalt
  - samme `browserId` forsøker å opprette flere deltakere
  - endringer i enhetsinformasjon for samme `browserId`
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
  - korte svar på vanlige spørsmål (FAQ): «QR-koden skanner ikke», «Jeg mistet siden», «Jeg skannet feil post», «Poengene mine mangler», «Jeg slettet nettleserdataene – hva gjør jeg?»
  - **kontaktskjema** (navn valgfritt, melding, valgfritt postnummer). `browserId` og siste skanninger legges automatisk ved for admin når deltakeren er identifisert.
  - kontaktinfo som settes av admin: support-e-post og telefon (eller SMS-/WhatsApp-nummer) som kan brukes under arrangementet
- Deltakeren kan ikke få identiteten automatisk tilbake ved bytte av telefon/nettleser eller sletting av nettleserdata. Ingen startlenke sendes på e-post.
- Feilmeldinger skal alltid si hva deltakeren kan gjøre videre og ha lenke til `/hjelp`.

**For arrangør:**
- `/admin/support` viser innkomne henvendelser i en enkel saksliste (status: `ny`, `under behandling`, `løst`), med deltaker, melding, tidspunkt og lenke til deltakerens skanninglogg.
- Admin kan markere en henvendelse som løst. Ikke send e-post til deltakere fra appen.
- **Manuelle justeringer:** admin kan legge til eller fjerne en skanning manuelt (med begrunnelse som logges), f.eks. hvis QR-koden var ødelagt eller hvis en post manglet fysisk.
- **Poststatus:** admin kan merke en post som «ute av drift». Posten gir da ikke poeng, og den teller ikke med i «x / totalt antall poster», slik at ingen taper på at en lapp er revet ned.
- **Admin-sjekkliste** (`/admin/sjekkliste`) før start: alle kampanjens QR-koder skrevet ut, test-skanning gjort på alle poster, support-kontakt fylt ut, tidspunkt satt.
- **Dagen-av-visning:** enkel oversikt med antall påmeldte, startet, pågående og avsluttet, antall skanninger siste 10 minutter, og åpne supportsaker. Oppdateres automatisk hvert 15. sekund.
- Ansvarlig for support (kontaktperson) og eventuelle tider settes i kampanjeinnstillingene og vises for deltakerne.

## 4. Ikke-funksjonelle krav

- **Språk i grensesnittet:** norsk bokmål.
- **Enkelhet:** få avhengigheter, enkel å kjøre lokalt og å deploye.
- **Sikkerhet:**
  - Hemmelige koder og tokens genereres med kryptografisk tilfeldighet.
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
- **E-post:** `nodemailer` med SMTP kun for tilbakestilling av admin-passord. Ingen e-post sendes til vanlige brukere.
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
  post_count         INTEGER         -- valgt antall poster i kampanjen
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
  number        INTEGER (1–post_count)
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
  browser_id    TEXT
  name          TEXT
  email         TEXT NOT NULL
  device_id     TEXT NULL
  ua_hash       TEXT NULL
  started_at    DATETIME NULL
  finished_at   DATETIME NULL
  status        TEXT DEFAULT 'ok'   -- ok | flagget | diskvalifisert
  created_at    DATETIME
  UNIQUE(campaign_id, browser_id)
  UNIQUE(campaign_id, email)

admin_users
  id            INTEGER PK
  username      TEXT UNIQUE
  password_hash TEXT
  email         TEXT          -- kun for tilbakestilling av admin-passord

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
  browser_id      TEXT
  created_at      DATETIME

support_tickets
  id              INTEGER PK
  campaign_id     INTEGER FK
  participant_id  INTEGER NULL
  name            TEXT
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
| GET | `/` | Registreringsside med obligatorisk e-postadresse |
| POST | `/pamelding` | Opprett deltaker med e-postadresse og `browserId` |
| POST | `/start` | Registrer start for identifisert deltaker |
| GET | `/p/:postId?k=...` | Registrer poeng for post |
| GET | `/min-side` | Mobilvisning med poeng og poster |
| POST | `/avslutt` | Avslutt løpet |
| GET | `/admin` | Innlogging / oversikt |
| POST | `/admin/passord/tilbakestill` | Send lenke for tilbakestilling til admin-e-postadressen |
| GET | `/admin/poster` | Rediger poster |
| GET | `/admin/qr/:postId.svg` | QR-kode for én post |
| GET | `/admin/print` | Utskriftsvisning av kampanjens QR-koder |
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
| POST | `/admin/support/:id` | Endre status |
| GET | `/hjelp` | FAQ og kontaktskjema |
| POST | `/hjelp` | Send supporthenvendelse |

## 8. Miljøvariabler (`.env.example`)

```
PORT=3000
BASE_URL=http://localhost:3000
ADMIN_USERNAME=admin
ADMIN_PASSWORD=endre-meg
ADMIN_EMAIL=admin@example.com
SESSION_SECRET=lang-tilfeldig-streng
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM="Postorientering <no-reply@example.com>"
```

SMTP-innstillinger i `.env` brukes kun til å sende lenke for tilbakestilling av admin-passord. Ingen e-post skal sendes til vanlige brukere.

## 9. Byggerekkefølge (til AI-assistenten)

1. **Prosjektoppsett:** mappestruktur, avhengigheter, `.env.example`, databaseoppsett og seeding av antall poster.
2. **Admin:** innlogging, redigering av poster.
3. **QR-generering og utskrift:** enkeltvis visning, `/admin/print` med A4-layout, valgfri PDF.
4. **Deltakerregistrering:** krev e-postadresse uten e-postbekreftelse; opprett og lagre `browserId` sikkert for identifisering under konkurransen. Ikke krev brukernavn eller passord.
5. **Initiering:** startside, starttidspunkt, cookie.
6. **Skanning:** `/p/:postId`, validering, poeng, dobbeltskanning.
7. **Mobilvisning:** `/min-side` med poeng, fremdrift og postliste.
8. **Resultater:** toppliste og CSV.
9. **Kampanjer:** statusmaskin (utkast → påmelding → aktiv → pause → avsluttet → arkivert), manuell og planlagt start/slutt, dupliser og nullstill.
10. **Juksforebygging:** minimumstid mellom skanninger, `browserId`-binding, valgfri postkode og kontrollspørsmål, `scan_log`, siden `/admin/mistenkelige`.
11. **Support:** `/hjelp` med FAQ og kontaktskjema, `/admin/support`, manuelle justeringer, post «ute av drift», sjekkliste og dashboard.
12. **Polering:** feilmeldinger på norsk, rate limiting, mobiltesting, README for drift.

Etter hvert steg: forklar kort hva som er laget, og hvordan det testes.

## 10. Akseptansekriterier

- [ ] Admin velger antall poster når kampanjen opprettes; dette antallet opprettes og kan redigeres.
- [ ] Alle QR-koder for kampanjens valgte antall poster kan vises og **skrives ut** på A4, og skanning åpner riktig post.
- [ ] Deltaker må registrere e-postadresse, men trenger ikke bekrefte den eller opprette brukernavn/passord.
- [ ] `browserId` brukes til å identifisere deltakeren under konkurransen.
- [ ] Ingen e-post sendes til vanlige deltakere.
- [ ] Poeng gis **ikke** før løpet er startet.
- [ ] Hver post gir poeng bare én gang per deltaker.
- [ ] Poeng og poster huskes når samme nettleser åpnes igjen med samme `browserId`.
- [ ] `/min-side` er lettlest og brukbar på en 360 px bred skjerm.
- [ ] Admin ser resultatliste og kan eksportere CSV.
- [ ] Feil QR-kode eller manglende start gir tydelige, norske feilmeldinger.
- [ ] Admin kan opprette en kampanje og **starte** den manuelt eller med planlagt tidspunkt.
- [ ] Admin kan **pause** og **avslutte** en kampanje. Etter avslutning gir ingen skanning poeng, og resultatene er låst.
- [ ] Skanning raskere enn minimumstiden avvises eller flagges, og havner i `/admin/mistenkelige`.
- [ ] Admin kan logge inn med brukernavn og passord og bruke e-postadressen sin til tilbakestilling av passord.
- [ ] Admin kan diskvalifisere en deltaker og trekke poeng, og handlingen logges.
- [ ] Deltaker kan sende supporthenvendelse uten e-post; admin ser henvendelsen i `/admin/support`.
- [ ] Admin kan merke en post som ute av drift uten at deltakere mister poeng.
- [ ] Alle skanneforsøk (også mislykkede) finnes i `scan_log`.

## 11. Utenfor omfang (første versjon)

- Betaling, konto for deltakere, push-varsler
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
