// Monta el asistente agéntico oficial (runtime/ de agentify-website) en la
// sección #agent-app de index.html.
//
// Estado 2027-01-01: runtime/ oficial copiado tal cual del repo de
// Cognizant (cognizant-ai-labs/agentic-web, commit e6dff3d) con la
// autorización expresa de Dostin. El asistente arranca solo al cargar la
// página; si el runtime fallara, la página sigue funcionando completa con
// el motor de reglas (que es el veredicto real) y el estado lo dice con
// honestidad.
//
// Todas las acciones de CENTINELA son de lectura (check_message, check_url,
// explain_verdict): no hay acciones irreversibles, así que no se necesita
// diálogo de confirmación propio.

const GREETING =
  "Hola, soy CENTINELA. Pégame el mensaje o enlace sospechoso tal como te " +
  "llegó y te digo PELIGRO, SOSPECHOSO o PARECE SEGURO, por qué, y qué hacer.";

async function startAssistant() {
  const status = document.querySelector("#assistant-status");
  const mount = document.querySelector("#agent-app");
  if (!status || !mount) return null;
  const siteBase = new URL("./", import.meta.url).href;
  try {
    const { boot } = await import("./runtime/index.js");
    const booted = await boot("#agent-app", {
      originUrl: siteBase,
      sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
    });
    const engine = booted?.engine;
    const needsKey =
      engine && !engine.mockLLM && !engine.publisherFundedLLM &&
      (!engine.byokKey || engine.byokKey === "demo");
    status.textContent = needsKey
      ? "Asistente listo. Para chatear con él, agrega tu clave en «AI model settings»."
      : "Asistente conectado a esta página.";
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first && !needsKey) first.textContent = GREETING;
    return engine ?? null;
  } catch {
    // Sin runtime oficial (o si falla): la página no se rompe.
    status.textContent =
      "El chat del asistente aún no está activo en esta copia; el analizador " +
      "de arriba funciona completo y es el que da el veredicto.";
    mount.hidden = true;
    return null;
  }
}

if (typeof window !== "undefined") {
  startAssistant();
}
