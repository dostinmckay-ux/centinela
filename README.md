# CENTINELA — escudo antiestafa en español, como web agéntica abierta

**Concurso:** Cognizant Open Agentic Web (Devpost) · **Entrega:** 11 de enero de 2027
(enviar el 10) · **Spec:** https://github.com/cognizant-ai-labs/agentic-web
(MVP Profile 0.3)

Pega un mensaje sospechoso —del «banco», un premio, un familiar con número
nuevo— y CENTINELA responde **PELIGRO / SOSPECHOSO / PARECE SEGURO**, **por
qué** (cada señal explicada en español sencillo) y **qué hacer ahora**.
Pensado para familias en Panamá y Latinoamérica que reciben estos mensajes
todos los días por WhatsApp y SMS.

Dos públicos, una sola página:

1. **Personas:** una web simple, sin registro, que analiza el mensaje **en el
   propio navegador** — el texto nunca sale del teléfono o la computadora.
2. **Otros agentes de IA:** una web agéntica abierta según la spec de
   Cognizant. Cualquier agente puede descubrir a CENTINELA por su manifiesto
   público y pedirle que revise un mensaje antes de que su usuario caiga.

## Cómo correrlo (sin build, sin instalar nada)

```bash
cd cognizant-centinela-web
python3 -m http.server 8080
# abre http://localhost:8080
```

> Ábrelo servido por HTTP, no con doble clic (`file://`): los módulos JS del
> navegador necesitan origen HTTP para importarse entre sí.

Pruebas (Node 18+):

```bash
node test.mjs   # 56 casos: estafas reales, normales, dominio, familia y archivos del agente
```

## Qué detecta

Motor de reglas en `centinela-core.js` (mismo código en navegador y Node),
con puntaje 0–100 y combinaciones críticas:

- **Códigos y claves:** pedir OTP/PIN/contraseña/datos de tarjeta (con o sin
  acentos: «codigo», «contrasena» también caen). Un código que *te llega* no
  se marca como peligro.
- **Enlaces:** dominio que suplanta una marca (Yappy, Banco General,
  Banistmo, Caja de Ahorros, BAC, Global Bank, Banco Nacional, Nequi,
  WhatsApp, Netflix… comparados contra su dominio oficial), acortadores
  (bit.ly…), extensiones típicas de fraude (.xyz, .click, .top…), IP en vez
  de dominio, punycode, destino escondido tras `@`, guiones y subdominios
  en exceso, palabras-trampa («seguro», «verifica», «soporte»).
- **Tácticas:** urgencia/amenaza de bloqueo, premio o dinero fácil, pago por
  adelantado para «liberar» algo, secreto/aislamiento («no le digas a
  nadie»), «hola mamá, cambié de número», inversión/cripto con ganancias
  garantizadas, préstamo y empleo falsos, suplantación de CSS/DGI/bono,
  soporte remoto (AnyDesk), QR trampa, paquete retenido, venta con
  comprobante falso, instalar APK fuera de la tienda, foto de la cédula.
  También caza palabras disfrazadas con números (`c0digo`, `banistm0`).
- **Combinaciones:** enlace + código, premio + pago previo, entidad +
  enlace no oficial, familiar + dinero, prisa + código, inversión + secreto,
  préstamo/empleo + pago previo, gobierno + enlace no oficial, soporte
  remoto + entidad (11 en total).
- **Salida explicable:** cada señal con severidad (grave/media/leve), tipo
  probable de estafa, montos mencionados, preguntas de verificación y
  **confianza calibrada con su motivo** (fuerza de las señales frente al
  umbral; nunca una probabilidad inventada ni «100% seguro»).
- **Enlace bajo la lupa:** dominio descompuesto (nombre real, subdominio,
  extensión), marca imitada, hospedaje gratuito, puerto raro, http sin
  candado — sin abrir el enlace.

Umbrales: ≥50 PELIGRO · 25–49 SOSPECHOSO · <25 PARECE SEGURO (nunca «100%
seguro»: siempre se recuerda verificar el remitente antes de pagar).

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Página completa nivel concurso: tema claro/oscuro, **modo familia** (letra grande), pestañas mensaje/enlace, 8 ejemplos precargados, medidor de riesgo, señales con severidad, inspector de dominio, preguntas de verificación, compartir por WhatsApp/copiar/descargar, historial local persistente (solo en el navegador, borrable), reglas de oro, FAQ, ajustes de IA opcionales (BYOK) y sección para agentes. Accesible (aria-live, foco visible, movimiento reducido, impresión). Expone `App.page.check_message` y WebMCP si el navegador lo soporta. `?demo=banco` precarga un ejemplo (para capturas). |
| `centinela-core.js` | Núcleo compartido v1.1.0: `analyzeMessage`, `checkUrl`/`analyzeDomain`, `explainVerdict` (+ modo familia), `analyzeOcrText`, `analyzeTranscript`, `analyzeMany`, `summarizeHistory`, `EXAMPLES`. Sin dependencias; el mismo archivo corre en el proyecto MACHINE AGE. |
| `site-actions.js` | Acciones del sitio que el runtime ofrece como `website_check_message`, `website_check_url`, `website_explain_verdict` (solo lectura, con esquema JSON). |
| `agent-manifest.json` | Manifiesto público del sitio agéntico (red, agente principal, router LLM, política de pares, acciones). |
| `.well-known/agent-manifest.json` | Copia exacta del manifiesto para descubrimiento estándar. Si editas uno, copia el otro (`test.mjs` verifica que sean idénticos). |
| `centinela.network.json` | Red de agentes en JSON (formato Neuro SAN de la spec): `centinela_assistant` (principal) + `explicador_familiar`. |
| `bridge/action-bridge.html` | Puente que otros sitios cargan en un marco oculto para usar las acciones de lectura por `postMessage`. |
| `agent-mcp.json` | Esquemas MCP declarados (facade pública aún no: bundle estático, ver AVANCE.md). |
| `_headers` | CORS (`Access-Control-Allow-Origin: *`) para los archivos públicos en Netlify/hosts compatibles. |
| `test.mjs` | 56 pruebas con casos reales (incl. falsos positivos que deben seguir limpios). |
| `screenshots/` | Capturas PNG verificadas (escritorio PELIGRO, móvil, tema oscuro) para Devpost. |
| `LICENSE` | MIT — código abierto, como pide la spec. |
| `AVANCE.md` | Qué funciona hoy, qué falta y el orden para entregar. |

## IA opcional (BYOK, como pide la spec)

El veredicto **siempre** sale de las reglas, sin clave y sin servidor. Si el
visitante quiere, en «⚙️ AI model settings» conecta su propio proveedor
OpenAI-compatible (por defecto Otari, `https://api.otari.ai/api/v1`, modelo
`alibaba/qwen3.8-flash`, los mismos valores del ejemplo oficial) y el modelo
solo *reexplica* el resultado en palabras más sencillas. La clave vive en
`sessionStorage` de su pestaña y viaja únicamente a su proveedor: el sitio
no paga llamadas ni ve la clave.

## Cómo entregar (Devpost, 11 ene 2027 — enviar el 10)

1. **Publicar la web** (con la cuenta de Dostin): GitHub Pages o Netlify,
   subiendo esta carpeta tal cual. Verificar que
   `https://TU-SITIO/agent-manifest.json` y
   `https://TU-SITIO/centinela.network.json` abran públicos y con CORS
   (en Netlify lo da `_headers`; comprobar con
   `curl -I https://TU-SITIO/agent-manifest.json`).
2. **Correr el chequeo oficial** del repo de la spec contra la URL pública:
   `node conformance/check_site.mjs https://TU-SITIO/` (Node 22+ y Chrome).
   Corregir lo que marque antes de entregar. Ver AVANCE.md: hoy falta
   integrar el runtime oficial del skill `agentify-website`, que es lo que
   ese chequeo ejercita en la página.
3. **Devpost:** título, descripción en inglés (borrador abajo), URL pública,
   URL del repo, capturas (veredicto PELIGRO, SOSPECHOSO y PARECE SEGURO) y
   el video de menos de 2 minutos con la voz de Dostin (guion abajo).
4. **Enviar el 10 de enero**, no el 11: margen por si la URL o el video
   fallan a última hora.

### Borrador de descripción Devpost (inglés, listo para pegar y ajustar)

> **CENTINELA — an open agentic anti-scam shield in plain Spanish.**
> Every day, families in Panama and Latin America get WhatsApp messages from
> a fake bank, a fake prize, or a fake "mom, I changed my number". CENTINELA
> is a public agentic website: paste the suspicious message and it answers
> PELIGRO / SOSPECHOSO / PARECE SEGURO (danger / suspicious / looks safe),
> why, and what to do — in Spanish simple enough for a grandmother. The
> analysis runs entirely in the visitor's browser with a transparent rule
> engine (impersonated bank domains, shorteners, urgency, code requests,
> advance-fee prizes, family impersonation), so the message never leaves the
> device and no key is needed. As an open agentic website (Cognizant MVP
> spec), it publishes `agent-manifest.json` and `centinela.network.json`;
> any other agent can discover `centinela_assistant` and call its read-only
> `website_check_message` action to protect its own users. An optional
> bring-your-own-key model only re-explains the verdict in simpler words —
> the verdict itself always comes from the rules.

## Guion del video (<2 min, voz de Dostin)

Grabar pantalla del teléfono o la compu + voz encima. Total hablado ≈ 230
palabras ≈ 1:40 a ritmo tranquilo. Practicarlo una vez en voz alta.

| Tiempo | En pantalla | Dostin dice |
|---|---|---|
| 0:00–0:15 | Su cara o la página de CENTINELA | «Hola, soy Dostin, de Panamá. En mi país, todos los días le llega a alguien un mensaje falso del banco o un premio que no existe. Y casi siempre cae un familiar.» |
| 0:15–0:35 | Pega el ejemplo «Banco falso» y toca Analizar | «Por eso hice CENTINELA. Pego el mensaje tal como llegó… y me dice PELIGRO, con el puntaje, y me explica por qué: el enlace se hace pasar por Yappy pero no es su dominio, me pide el código y me mete prisa.» |
| 0:35–0:55 | Baja a «Qué hacer ahora» y toca Compartir | «Y no solo dice peligro: dice qué hacer. No tocar el enlace, no dar códigos, avisar a un familiar. Y con este botón se lo mando a mi familia por WhatsApp.» |
| 0:55–1:15 | Ejemplo «Hola mamá» → PELIGRO; ejemplo normal → PARECE SEGURO | «También caza el clásico “hola mamá, cambié de número”… y un mensaje normal lo deja pasar, porque no todo es estafa.» |
| 1:15–1:40 | Muestra `agent-manifest.json` / sección «Para otros agentes» | «Lo importante: CENTINELA es una web agéntica abierta. Publica su manifiesto y su red de agentes, así cualquier otro agente de IA puede descubrirla y pedirle que revise un mensaje antes de que su usuario caiga. Y todo corre en el navegador: el mensaje nunca sale de tu teléfono.» |
| 1:40–1:55 | Página principal | «CENTINELA: un escudo antiestafa en español sencillo, para personas y para agentes. Gracias.» |

Consejos: grabar en un cuarto sin eco, leer despacio, y si una toma sale mal
se repite solo ese pedazo. Subir el video donde pida Devpost (YouTube no
listado o el que acepte el formulario) y pegar el enlace.

## Privacidad y límites honestos

- Sin servidor, sin cuentas, sin analítica: nada se envía a ningún lado
  (salvo la explicación con IA opcional, a tu proveedor y con tu clave).
- Es un motor de reglas transparente, no un oráculo: una estafa muy bien
  escrita sin señales conocidas puede pasar como PARECE SEGURO. Por eso el
  veredicto nunca promete seguridad total.
- Las marcas y dominios oficiales cubren Panamá y servicios comunes en
  LatAm; ampliar la lista es agregar una línea en `BRANDS`.
