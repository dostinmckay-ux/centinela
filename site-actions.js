// Acciones del sitio que el runtime ofrece al modelo como website_* tools
// (spec Open Agentic Web: cada acción declara nombre, propósito, esquema de
// entrada y efecto). Todas son de lectura: CENTINELA nunca escribe, paga ni
// envía nada en nombre del visitante.
import { analyzeMessage, checkUrl, explainVerdict } from "./centinela-core.js";

export const actions = [
  {
    name: "check_message",
    description:
      "Analiza un mensaje sospechoso en español (WhatsApp, SMS, correo) y devuelve " +
      "veredicto PELIGRO / SOSPECHOSO / PARECE SEGURO, puntaje 0-100, tipo probable " +
      "de estafa, confianza calibrada con su motivo, las señales detectadas con " +
      "severidad y porqué, preguntas de verificación y qué hacer. Úsala siempre antes de opinar sobre " +
      "si un mensaje es estafa; no inventes el veredicto.",
    kind: "read",
    parameters: {
      type: "object",
      properties: {
        message: { type: "string", description: "Texto completo del mensaje sospechoso, con su enlace si trae uno." },
      },
      required: ["message"],
    },
    handler: ({ message }) => analyzeMessage(message),
  },
  {
    name: "check_url",
    description:
      "Revisa un enlace suelto sin abrirlo: dominio oficial o suplantado (con la " +
      "marca imitada), acortador, extensión sospechosa, IP, punycode, hospedaje " +
      "gratuito, puerto raro. Devuelve veredicto, puntaje, señales y el dominio descompuesto.",
    kind: "read",
    parameters: {
      type: "object",
      properties: {
        url: { type: "string", description: "El enlace a revisar, tal como llegó." },
      },
      required: ["url"],
    },
    handler: ({ url }) => checkUrl(url),
  },
  {
    name: "explain_verdict",
    description:
      "Convierte el resultado de check_message en un texto corto en español sencillo, " +
      "listo para reenviar a un familiar por WhatsApp.",
    kind: "read",
    parameters: {
      type: "object",
      properties: {
        message: { type: "string", description: "Texto completo del mensaje sospechoso." },
        family: { type: "boolean", description: "true = resumen ultracorto en modo familia, listo para reenviar." },
      },
      required: ["message"],
    },
    handler: ({ message, family }) => ({ text: explainVerdict(analyzeMessage(message), { family: Boolean(family) }) }),
  },
];

// Registro para runtimes que esperan una función de arranque y para la
// propia página (window.App.page, igual que el ejemplo oficial de la spec).
export function registerActions(target = {}) {
  for (const action of actions) target[action.name] = (args) => action.handler(args ?? {});
  return target;
}
