# Publicar CENTINELA — qué falta y en qué orden

Estado 2027-01-01: proyecto listo en esta carpeta. **Nada subido a ninguna
cuenta.** Entrega Devpost: 11 ene 2027, 11:00 Panamá (enviar el 10).

## Runtime oficial: integrado (2027-01-01, con el sí expreso de Dostin)

`runtime/` copiado tal cual del repo oficial
https://github.com/cognizant-ai-labs/agentic-web (commit `e6dff3d`), sin
editarlo. Verificado en Chromium local: el asistente arranca en
`#agent-app` y pide la clave BYOK; el analizador funciona completo.
Chequeo oficial de conformidad en local: archivos todos PASS y R1 PASS
(tras añadir las entradas toolbox `website_*` a la red); el chequeo de
página no pudo correr en esta VM por el sandbox de Chrome (detalle en
`AVANCE.md`). Contra la URL pública, correrlo donde Chrome arranque con
su sandbox.

## Publicar la URL (con la cuenta de Dostin — Noor lo hace con él presente)

Opción recomendada: **GitHub Pages** (repo público = también cumple el
requisito de código abierto y el enlace de repo de Devpost).
1. Dostin entra a su GitHub (dostinmckay-ux); Noor crea el repo público
   `centinela` y sube esta carpeta tal cual.
2. Activar Pages desde la rama principal, carpeta raíz.
3. Verificar la URL pública: página, `agent-manifest.json`,
   `.well-known/agent-manifest.json`, `centinela.network.json` y
   `bridge/action-bridge.html` abren sin login.
   (En Netlify, `_headers` ya da el CORS; en GitHub Pages los JSON públicos
   se sirven con CORS abierto por defecto — verificar con `curl -I`.)
4. Correr el chequeo oficial contra la URL pública y corregir lo que
   marque, hasta PASS o documentar el FAIL exacto. (En local los archivos
   ya dan PASS; falta el chequeo de página, que en esta VM no corre por
   el sandbox de Chrome — ver `AVANCE.md`.)

## Entregar en Devpost (10 de enero)

1. Pegar los textos de `DEVPOST.md` (solo faltan las 2 URL y el video).
2. Subir capturas de `screenshots/` (PELIGRO escritorio/móvil, oscuro).
3. Video <2 min con la voz de Dostin: guion paso a paso en `GUION-VIDEO.md`.
4. Enviar y verificar el mensaje de confirmación; guardar captura.

## De Dostin solo falta

1. **Su login** de GitHub al publicar (él entra, Noor sube).
2. **Grabar el video** con el guion (sin cara, solo pantalla y voz).


## Publicación GitHub (2027-01-01)

- Repo público creado con autorización de Dostin: https://github.com/dostinmckay-ux/centinela
- URL Pages prevista: https://dostinmckay-ux.github.io/centinela/ — **pendiente activar y verificar**.
- Intento de subida por GitHub connector: rechazado 403 «Resource not accessible by integration» al inicializar el repo vacío; falta seleccionar `centinela` en la instalación de la GitHub App de Muse. Nada quedó subido todavía.
- La vía snapshot del conector solo admite UTF-8: las 3 capturas PNG de `screenshots/` quedan fuera de esa subida y se conservan localmente para Devpost.
