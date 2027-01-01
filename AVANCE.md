# AVANCE — CENTINELA Web (Cognizant Open Agentic Web)

Actualizado: 2027-01-01. Entrega Devpost: **11 ene 2027** (enviar el 10).
Video <2 min con voz de Dostin (guion exacto paso a paso en `GUION-VIDEO.md`).
Textos Devpost en inglés listos en `DEVPOST.md`; pasos de publicación en
`PUBLICAR.md`. Repo git local (rama `main`). **Runtime oficial integrado**
2027-01-01 con la autorización expresa de Dostin: `runtime/` copiado tal
cual de `cognizant-ai-labs/agentic-web` (commit `e6dff3d`, sin editarlo);
el asistente arranca solo en `#agent-app` (verificado en Chromium: estado
«Asistente listo… agrega tu clave en AI model settings», como espera el
BYOK). El chequeo de conformidad marcó que faltaban las entradas toolbox
`website_*` en la red; añadidas y R1 pasó a PASS.

## ✅ Funciona hoy (verificado)

- **Motor de reglas real** (`centinela-core.js` v1.1.0, núcleo compartido
  con MACHINE AGE): códigos/claves (también disfrazados `c0digo`), enlaces
  (suplantación de marcas de Panamá/LatAm contra dominio oficial —también
  `banistm0`—, acortadores, TLD sospechoso, IP, punycode, `@`, hospedaje
  gratuito, puerto raro, http), urgencia, premios, pago anticipado,
  secreto, «hola mamá», inversión cripto, préstamo/empleo falsos,
  CSS/DGI/bono, soporte remoto, QR trampa, paquete retenido, venta con
  comprobante falso, APK, foto de cédula + 11 combinaciones críticas.
  Salida: veredicto + puntaje + señales con severidad + tipo probable +
  confianza calibrada con motivo (sin probabilidad inventada) + preguntas
  de verificación + resumen familiar + dominio descompuesto.
- **Página nivel concurso** (`index.html`, sin build): tema claro/oscuro,
  modo familia, pestañas mensaje/enlace, 8 ejemplos de un toque, medidor
  de riesgo, señales con gravedad, inspector de dominio, compartir por
  WhatsApp/copiar/descargar veredicto, historial local persistente
  borrable, reglas de oro, FAQ, accesibilidad (aria-live, foco, movimiento
  reducido, impresión) y ajustes de IA opcionales BYOK (Otari por defecto,
  clave solo en `sessionStorage`; el modelo solo reexplica).
- **Capturas verificadas** en `screenshots/` (Chromium headless local):
  PELIGRO escritorio 1280×1900, PELIGRO móvil 412×1500@2x, inicio oscuro.
- **LICENSE MIT** añadida (código abierto de la spec).
- **Superficie agéntica según la spec MVP 0.3** (leída del repo oficial):
  `agent-manifest.json` (+ copia `.well-known/`), `centinela.network.json`
  con `centinela_assistant` + `explicador_familiar`, acciones de lectura
  `website_check_message` / `website_check_url` / `website_explain_verdict`
  en `site-actions.js`, puente `bridge/action-bridge.html` por
  `postMessage`, `App.page` en la página, WebMCP si el navegador lo trae,
  `agent-mcp.json` con esquemas declarados y `_headers` de CORS.
- **Pruebas:** `node test.mjs` → **56/56 pasan** (antes 27: estafas,
  sospechosos, normales/falsos positivos, OTP legítimo, dominio, confianza
  calibrada, modo familia, OCR/voz, ejemplos declarados y coherencia
  manifiesto/red/acciones). MACHINE AGE: 22/22 sobre el mismo núcleo.
  Las pruebas cazaron y corrigieron huecos reales (inversión+secreto,
  acortador solo, «da tu código», empleo que cobraba sin sumar pago previo).
- **Servido local verificado** por HTTP (ver nota de verificación abajo).

## ⚠️ Lo que falta para entregar bien (en orden)

1. ~~Integrar el runtime oficial~~ **Hecho** (ver arriba).
2. **Publicar** en GitHub Pages o Netlify con la cuenta de Dostin y
   verificar URL pública + CORS de los JSON. (No se subió nada a ninguna
   cuenta en esta sesión, por instrucción.)
3. **Correr `check_site.mjs`** contra la URL pública y corregir lo que
   marque; repetir hasta PASS o documentar el FAIL exacto. En local ya
   corrió (ver Verificación): archivos todos PASS; el chequeo de página no
   pudo correr en esta VM porque Chrome no tiene sandbox utilizable aquí
   (root exige `--no-sandbox`, que el chequeo nunca desactiva, y como
   usuario sin privilegios la VM bloquea el sandbox). Contra la URL
   pública hay que correrlo en una máquina donde Chrome arranque con su
   sandbox, o asumir ese riesgo documentado.
4. **Video <2 min** con la voz de Dostin (guion listo en README) y capturas
   de los 3 veredictos.
5. **Devpost:** pegar descripción (borrador en inglés en README), URL
   pública, repo, video y capturas. Enviar el **10 de enero**.

## Mejoras si sobra tiempo (no bloquean)

- Más marcas/dominios oficiales y patrones nuevos según casos reales.
- (Hecho el 2027-01-01: préstamos falsos, CSS/DGI, modo «solo enlace» en
  la UI, modo familia, historial local y capturas.)
- Registrar el agente en el índice NANDA que menciona la spec.
- Conectar un sitio socio real para demostrar llamada agente↔agente.

## Verificación de esta sesión

- `node test.mjs` → 56 pruebas, exit 0 (MACHINE AGE: 22, exit 0).
- Servidor local `python3 -m http.server` + `curl` a `index.html`,
  `agent-manifest.json`, `centinela.network.json`, `.well-known/…`, puente,
  `centinela-core.js` y `site-actions.js` (todos 200).
- Capturas con Chromium headless local revisadas a la vista
  (`screenshots/`, 3 PNG).
- No se creó ninguna cuenta ni se subió nada.

### Runtime oficial + conformidad (2027-01-01, con el sí de Dostin)

- `runtime/` copiado tal cual de `skills/agentify-website/runtime/` del
  repo oficial (commit `e6dff3d`), sin editar ningún archivo suyo.
- Página servida local con CORS `*` (como GitHub Pages) y abierta en
  Chromium: el asistente oficial arranca, monta su chat en `#agent-app`
  y el estado dice que falta la clave BYOK. El analizador sigue completo.
- Chequeo oficial `node conformance/check_site.mjs http://127.0.0.1:18765/
  --local-site` (sin clave Otari: salta la petición real, puede dar PASS):
  **todos los chequeos de archivos PASS** (S1, M1–M5, L1, N1–N12, F1) y
  **R1 runtime.reference PASS** («The reference runtime loads it and
  starts at the front agent») tras añadir las entradas toolbox
  `website_check_message/check_url/explain_verdict` a la red. Único WARN:
  S2 https, esperado en local; la URL publicada debe ser https.
- **Chequeo de página no corrió en esta VM** (exit 2): Chrome no arranca
  con su sandbox aquí — como root exige `--no-sandbox` (el chequeo nunca
  lo desactiva) y como `nobody` la VM bloquea el sandbox («No usable
  sandbox», ni con el helper SUID). El propio informe dice que es un
  problema del chequeo, no del sitio, y que los archivos cumplen Stage 1.
  Pendiente: correrlo contra la URL pública donde Chrome sí arranque, o
  documentar el riesgo. Sin clave Otari tampoco se confirmó que un modelo
  real acepte las peticiones de la página.


## Publicación GitHub (2027-01-01)

- Repo público creado con autorización de Dostin: https://github.com/dostinmckay-ux/centinela
- URL Pages prevista: https://dostinmckay-ux.github.io/centinela/ — **pendiente activar y verificar**.
- Intento de subida por GitHub connector: rechazado 403 «Resource not accessible by integration» al inicializar el repo vacío; falta seleccionar `centinela` en la instalación de la GitHub App de Muse. Nada quedó subido todavía.
- La vía snapshot del conector solo admite UTF-8: las 3 capturas PNG de `screenshots/` quedan fuera de esa subida y se conservan localmente para Devpost.
