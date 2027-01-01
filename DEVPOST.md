# Devpost submission texts — CENTINELA (Cognizant Open Agentic Web)

Deadline: Jan 11, 2027, 11:00 a.m. Panama (submit Jan 10). Paste as-is;
only replace the two URLs once the site is published.

## Project name
CENTINELA — an open agentic anti-scam shield in plain Spanish

## Tagline (≤200 characters)
Paste the suspicious WhatsApp message; CENTINELA answers PELIGRO, SOSPECHOSO or PARECE SEGURO — why, and what to do. Other agents can call it too.

## Project URL (public agentic website)
https://dostinmckay-ux.github.io/centinela/ (pending activation/verification)

## Code repository
https://github.com/dostinmckay-ux/centinela (MIT license)

## Video
<PASTE YOUTUBE URL HERE> — under 2 minutes, narrated by the author.

## Description (English, paste into Devpost)

### Inspiration
In Panama, scam messages arrive every day: a fake bank warning that your
account will be blocked, a prize you never entered, a "mom, I changed my
number" text asking for money. The person who falls for it is usually not
careless — the message is designed to rush and isolate them, and there is
nobody to ask in that moment. CENTINELA is the someone to ask, in Spanish
simple enough for a grandmother.

### What it does
CENTINELA is a public agentic website. Paste the suspicious message (or just
the link) and it answers **PELIGRO / SOSPECHOSO / PARECE SEGURO** (danger /
suspicious / looks safe), a 0–100 risk score, **why** — each signal
explained in plain Spanish with its severity — and **what to do now**,
including a two-sentence family summary ready to forward on WhatsApp.

It catches: requests for codes, PINs and card data (including disguised
spellings like `c0digo`); links that impersonate Panama and Latin American
banks and services (Yappy, Banco General, Banistmo, Nequi, WhatsApp…)
checked against their official domains; shorteners, fraud-typical TLDs, IP
hosts, punycode and free-hosting traps; urgency and secrecy pressure; fake
prizes and advance fees; family impersonation; crypto-investment, fake-loan
and fake-job scams; government impersonation (CSS/DGI); remote-support
(AnyDesk), QR and retained-package scams; fake payment receipts; sideloaded
APKs; and 11 critical signal combinations. Confidence is calibrated with its
reason — never an invented probability, never "100% safe".

### How it is an open agentic website
Following the Cognizant Worldwide Agentic Web MVP spec, CENTINELA publishes
`agent-manifest.json` (also under `.well-known/`) and
`centinela.network.json`, a two-agent network: `centinela_assistant` (front
agent) and `explicador_familiar` (plain-language family summaries). The
assistant must call the site's own read-only actions —
`website_check_message`, `website_check_url`, `website_explain_verdict` —
before giving any verdict, so it can never invent one. Any other agent
website can discover CENTINELA from its manifest and call those same
read-only actions through the bridge to protect its own users. All actions
are read-only: CENTINELA never writes, pays, or sends anything on a
visitor's behalf.

### How we built it
A transparent, dependency-free rule engine (`centinela-core.js`) runs
entirely in the visitor's browser — the suspicious message never leaves the
phone or computer, no account, no server, no key needed. The same core runs
in Node for tests: **56 automated tests** cover real scam patterns, normal
messages that must stay clean, legitimate one-time codes, domain
impersonation, family mode and manifest/network coherence. The page adds a
risk gauge, signal severities, a domain inspector, one-tap examples, local
history, dark theme and a large-type family mode. An optional
bring-your-own-key model (Otari by default, as in the official example) only
re-explains the verdict in simpler words; the verdict itself always comes
from the rules, and the key stays in the visitor's tab.

### Challenges
Balancing sensitivity with false positives: a legitimate bank code must not
be flagged as danger, and a normal family message must pass. Disguised
words (`banistm0`, `c0digo`), impersonated domains that look almost right,
and combinations that are only damning together (prize + advance fee,
family + money) each needed their own tests — several real gaps were caught
and fixed by the test suite.

### Accomplishments
A working public anti-scam agent for Spanish speakers that other agents can
call, with explainable verdicts, honest confidence, and privacy by design:
nothing to sign up for, nothing sent anywhere.

### What we learned
Explainability is the product: people do not need a score, they need the
reason in their own words and the next safe step. And an agent that must
call a grounded tool before opining is far more trustworthy than one that
answers from memory.

### What's next
More official brand/domain coverage across Latin America, screenshot and
voice-note input, registering in the NANDA index, and a live partner site
demonstrating agent-to-agent calls.

## Built with
JavaScript (no dependencies), HTML/CSS, Neuro SAN-style agent network JSON,
Open Agentic Web MVP spec, Otari (optional BYOK explanation), Node test
runner.

## Try it — sample queries for judges
1. `Tu cuenta Yappy será bloqueada hoy. Entra a yappy-seguro.xyz y confirma tu código.` → PELIGRO
2. `Hola mamá, cambié de número, necesito que me transfieras dinero.` → PELIGRO
3. `https://banistmo-verifica.click/login` → PELIGRO (impersonated domain)
4. A normal family message → PARECE SEGURO


## Publicación GitHub (2027-01-01)

- Repo público creado con autorización de Dostin: https://github.com/dostinmckay-ux/centinela
- URL Pages prevista: https://dostinmckay-ux.github.io/centinela/ — **pendiente activar y verificar**.
- Intento de subida por GitHub connector: rechazado 403 «Resource not accessible by integration» al inicializar el repo vacío; falta seleccionar `centinela` en la instalación de la GitHub App de Muse. Nada quedó subido todavía.
- La vía snapshot del conector solo admite UTF-8: las 3 capturas PNG de `screenshots/` quedan fuera de esa subida y se conservan localmente para Devpost.
