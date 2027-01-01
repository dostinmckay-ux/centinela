// CENTINELA core — motor de reglas antiestafa en español.
// Corre igual en el navegador (index.html, bridge) y en Node (test.mjs).
// Sin servidor y sin enviar el mensaje a ningún lado: el análisis es local.
//
// Contrato público (lo usan la UI y otros agentes vía site-actions.js):
//   analyzeMessage(texto, opciones?) -> { verdict, score, confidence,
//     confidenceReason, scamType, signals[], actions[], verifyQuestions[],
//     urls[], amounts[], familySummary, language, empty, version }
//   checkUrl(url)         -> { url, host, verdict, score, signals[],
//                              official, domain{...} }
//   explainVerdict(r, {family}) -> texto corto en español sencillo
//   analyzeUrl / analyzeMany / analyzeOcrText / analyzeTranscript /
//   summarizeHistory / EXAMPLES
// verdict ∈ "PELIGRO" | "SOSPECHOSO" | "PARECE SEGURO"
// Cada señal: { id, category, severity: alta|media|baja|info, points, why }

export const VERSION = "1.1.0";
export const VERDICTS = ["PELIGRO", "SOSPECHOSO", "PARECE SEGURO"];

// Quita acentos y baja a minúsculas: "código", "codigo" y "CÓDIGO" caen en
// la misma regla.
export function normalize(text = "") {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Variante "leet": c0digo, c1ave, yapp1… los estafadores disfrazan palabras
// con números para saltarse filtros simples.
export function deLeet(text = "") {
  return normalize(text).replace(/[a-z0-9]+/g, (w) =>
    /[a-z]/.test(w) && /\d/.test(w)
      ? w.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e")
         .replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t")
      : w);
}

export function severityOf(points) {
  return points >= 25 ? "alta" : points >= 14 ? "media" : points > 0 ? "baja" : "info";
}

function signal(id, category, points, why) {
  return { id, category, severity: severityOf(points), points, why };
}

// ---------------------------------------------------------------------------
// Enlaces
// ---------------------------------------------------------------------------

const SHORTENERS = [
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "rb.gy", "cutt.ly", "shorturl.at",
  "is.gd", "ow.ly", "rebrand.ly", "acortar.link", "shorten.asia", "s.id",
  "buff.ly", "tiny.cc", "v.gd", "qr.ae", "bl.ink", "short.io",
];

const SUSPICIOUS_TLDS = [
  ".xyz", ".top", ".click", ".link", ".online", ".site", ".icu", ".buzz",
  ".rest", ".cfd", ".sbs", ".quest", ".monster", ".zip", ".mov", ".tk",
  ".ml", ".ga", ".cf", ".gq", ".work", ".live", ".today", ".vip", ".shop",
  ".store", ".fun", ".pw", ".su", ".cc",
];

// Hospedajes gratuitos donde cualquiera publica una página en minutos.
// No son malos por sí solos, pero un «banco» ahí es casi seguro falso.
const FREE_HOSTING = [
  ".netlify.app", ".vercel.app", ".github.io", ".pages.dev", ".workers.dev",
  ".blogspot.com", ".weebly.com", ".wixsite.com", ".firebaseapp.com",
  ".web.app", ".repl.co", ".glitch.me", ".000webhostapp.com", ".surge.sh",
];

// Marcas que las estafas suplantan en Panamá / LatAm y su dominio oficial.
// Si el enlace nombra la marca pero NO es su dominio, es suplantación.
const BRANDS = [
  { name: "Yappy", keys: ["yappy"], official: ["yappy.com.pa", "bgeneral.com"] },
  { name: "Banco General", keys: ["banco general", "bgeneral"], official: ["bgeneral.com"] },
  { name: "Banistmo", keys: ["banistmo"], official: ["banistmo.com"] },
  { name: "Caja de Ahorros", keys: ["caja de ahorros", "cajadeahorros"], official: ["cajadeahorros.com.pa"] },
  { name: "BAC", keys: ["bac credomatic", "baccredomatic"], official: ["baccredomatic.com"] },
  { name: "Global Bank", keys: ["global bank", "globalbank"], official: ["globalbank.com.pa"] },
  { name: "Banco Nacional", keys: ["banco nacional", "banconal"], official: ["banconal.com.pa"] },
  { name: "Multibank", keys: ["multibank"], official: ["multibank.com.pa"] },
  { name: "Metrobank", keys: ["metrobank"], official: ["metrobank.com.pa"] },
  { name: "Nequi", keys: ["nequi"], official: ["nequi.com.co", "nequi.com.pa"] },
  { name: "WhatsApp", keys: ["whatsapp"], official: ["whatsapp.com", "wa.me"] },
  { name: "Instagram", keys: ["instagram"], official: ["instagram.com"] },
  { name: "Facebook", keys: ["facebook", "meta"], official: ["facebook.com", "meta.com"] },
  { name: "Netflix", keys: ["netflix"], official: ["netflix.com"] },
  { name: "Amazon", keys: ["amazon"], official: ["amazon.com"] },
  { name: "PayPal", keys: ["paypal"], official: ["paypal.com"] },
  { name: "Correos / paquetería", keys: ["correos", "dhl", "fedex", "ups"], official: ["correos.gob.pa", "dhl.com", "fedex.com", "ups.com"] },
  { name: "Gobierno de Panamá", keys: ["gobpa", "gobierno", "csspanama", "dgi"], official: ["gob.pa"] },
];

export function extractUrls(text = "") {
  const raw = String(text ?? "");
  const found = raw.match(/\b(?:https?:\/\/|www\.)[^\s<>"')\]]+/gi) || [];
  const bare = raw.match(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>"')\]]*)?/gi) || [];
  const all = [...found];
  for (const b of bare) {
    if (/\.(com|net|org|pa|co|xyz|top|click|link|online|site|info|live|today|work|icu|buzz|rest|cfd|sbs|quest|monster|zip|mov|tk|ml|ga|cf|gq|me|io|app|lat|shop|store|vip|pro|cc|ly|gl|gd|at|id|asia|fun|pw|su|dev|sh)\b/i.test(b)
        && !all.some((u) => u.includes(b))) all.push(b);
  }
  return [...new Set(all.map((u) => u.replace(/[.,;:!?]+$/, "")))];
}

function parseUrl(url) {
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : "https://" + url);
  } catch {
    return null;
  }
}

// Descompone el dominio para explicarlo en la UI: qué parte es el nombre
// real y qué parte es disfraz (subdominios, extensión, etc.).
export function analyzeDomain(url = "") {
  const parsed = parseUrl(String(url ?? ""));
  if (!parsed) return { host: "", valid: false };
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  const parts = host.split(".").filter(Boolean);
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  // Dominio registrable aproximado: respeta sufijos de dos niveles (.com.pa).
  const twoLevel = /\.(com|net|org|gob|edu|ac)\.(pa|co|mx|ar|pe|cl|br|uy|gt|cr|do)$/.test(host);
  const registrable = isIp ? host : parts.slice(twoLevel ? -3 : -2).join(".");
  const subdomain = isIp ? "" : parts.slice(0, parts.length - registrable.split(".").length).join(".");
  const squashed = deLeet(host).replace(/[^a-z]/g, "");
  let brandImpersonated = null;
  let officialBrand = null;
  for (const brand of BRANDS) {
    if (brand.official.some((d) => host === d || host.endsWith("." + d))) officialBrand = brand.name;
    else if (!brandImpersonated &&
             brand.keys.some((k) => squashed.includes(k.replace(/[^a-z]/g, ""))))
      brandImpersonated = brand.name;
  }
  return {
    valid: true, host, registrable, subdomain,
    tld: isIp ? "" : "." + parts[parts.length - 1],
    isIp,
    isShortener: SHORTENERS.some((d) => host === d || host.endsWith("." + d)),
    isFreeHosting: FREE_HOSTING.some((d) => host.endsWith(d)),
    isPunycode: host.includes("xn--"),
    hasUserinfo: Boolean(parsed.username || parsed.password),
    port: parsed.port || "",
    scheme: parsed.protocol.replace(":", ""),
    path: parsed.pathname || "/",
    brandImpersonated, officialBrand,
  };
}

export function checkUrl(url = "") {
  const raw = String(url ?? "").trim();
  const domain = analyzeDomain(raw);
  const host = domain.host || "";
  const signals = [];
  let score = 0;
  const add = (points, why) => { score += points; signals.push(signal("enlace", "enlace", points, why)); };

  if (!domain.valid || !host)
    return { url: raw, host, verdict: "SOSPECHOSO", score: 0, official: false,
             signals: [signal("enlace", "enlace", 0, "No pude leer ese enlace: si no se entiende a dónde lleva, no lo toques.")],
             domain };

  if (domain.officialBrand) {
    signals.push(signal("enlace", "enlace", 0,
      `El enlace sí es del dominio oficial de ${domain.officialBrand} (${host}). Aun así, entra mejor escribiendo tú la dirección o desde la app.`));
    return { url: raw, host, verdict: "PARECE SEGURO", score: 0, official: true, signals, domain };
  }

  if (domain.isShortener)
    add(26, `El enlace está acortado (${host}): no se ve a dónde lleva de verdad.`);
  if (SUSPICIOUS_TLDS.some((t) => host.endsWith(t)))
    add(18, `El dominio usa una extensión muy usada en estafas (${host}).`);
  if (domain.isIp)
    add(30, "El enlace lleva a una dirección IP (solo números), no a un sitio con nombre: señal clásica de fraude.");
  if (domain.isPunycode)
    add(28, "El dominio usa caracteres disfrazados (punycode) para imitar a otro sitio.");
  if (/[^\x00-\x7F]/.test(raw))
    add(20, "El enlace trae letras de otro alfabeto disfrazadas de letras normales (por ejemplo una «а» cirílica que parece «a»).");
  if (domain.hasUserinfo || /@/.test(raw.split("/")[2] || ""))
    add(24, "El enlace esconde el destino real detrás de un «@»: lo que va antes del @ es decoración, el sitio real es lo que va después.");
  if ((host.match(/-/g) || []).length >= 2)
    add(10, `El dominio tiene muchos guiones (${host}), típico de páginas falsas hechas a la carrera.`);
  if (host.split(".").length >= 4)
    add(10, `El dominio tiene demasiados niveles (${host}) para parecer oficial sin serlo. El nombre real es «${domain.registrable}».`);
  if (domain.isFreeHosting)
    add(14, `La página vive en un hospedaje gratuito (${host}), donde cualquiera publica en minutos. Un banco o entidad real no usa eso.`);
  if (domain.scheme === "http")
    add(6, "El enlace no usa conexión segura (http, sin la «s»): lo que escribas ahí viaja sin candado.");
  if (domain.port && !["80", "443"].includes(domain.port))
    add(12, `El enlace usa un puerto raro (:${domain.port}), algo que los sitios oficiales casi nunca hacen en mensajes.`);
  const digits = (host.match(/\d/g) || []).length;
  if (digits >= 4 && !domain.isIp)
    add(8, `El dominio lleva muchos números (${host}), típico de dominios desechables de fraude.`);

  if (domain.brandImpersonated) {
    const brand = BRANDS.find((b) => b.name === domain.brandImpersonated);
    add(34, `El enlace se hace pasar por ${brand.name} pero el dominio es ${host}, no el oficial (${brand.official[0]}).`);
  }
  const squashed = deLeet(host).replace(/[^a-z]/g, "");
  if (/(seguro|verifica|validar|actualiza|soporte|premio|gratis|banco|cuenta|login|acceso)/.test(squashed))
    add(12, `El dominio usa palabras de confianza («seguro», «verifica», «soporte»…) para parecer legítimo: ${host}.`);
  if (/\/(login|verifica|validar|actualiza|confirma|cuenta|acceso|seguridad)/i.test(domain.path))
    add(8, `La ruta del enlace («${domain.path}») pide entrar o verificar datos: ahí es donde capturan claves.`);

  if (score === 0)
    add(8, `Trae un enlace (${host}) que no es de un dominio oficial conocido: verifica antes de tocarlo.`);

  score = Math.min(60, score);
  const verdict = score >= 40 ? "PELIGRO" : score >= 18 ? "SOSPECHOSO" : "PARECE SEGURO";
  signals.sort((a, b) => b.points - a.points);
  return { url: raw, host, verdict, score, official: false, signals, domain };
}

export const analyzeUrl = checkUrl;

// ---------------------------------------------------------------------------
// Reglas de texto. Cada categoría suma una sola vez, para que un mensaje
// largo no infle el puntaje repitiendo lo mismo.
// ---------------------------------------------------------------------------

const RULES = [
  { id: "codigo", category: "código o clave", points: 38,
    re: /\b(codigo|clave|contrasena|pin|otp|token)\b[^.]{0,40}\b(dime|dame|envia|envie|manda|mande|pasa|pase|comparte|comparta|ingresa|ingrese|escribe|escriba|dicta|dicte|reenvia|reenvie)\b|\b(dime|dame|da|pasame|enviame|mandame|comparteme|envia|envie|manda|mande|pasa|pase|comparte|comparta|ingresa|ingrese|escribe|escriba|dicta|dicte|reenvia|reenvie)\b[^.]{0,40}\b(codigo|clave|contrasena|pin|otp|token)\b|codigo de (6|seis) digitos|numero de (tu )?tarjeta|datos de (tu )?tarjeta|cvv|fecha de vencimiento de tu tarjeta/,
    why: "Pide un código, clave o datos de tarjeta. Ningún banco serio pide eso por mensaje: quien te lo pide quiere entrar a tu cuenta." },
  { id: "urgencia", category: "urgencia / amenaza", points: 20,
    re: /urgente|inmediatamente|ahora mismo|ultima oportunidad|hoy vence|vence hoy|en \d+ (minutos|horas)|sera bloquead|cuenta bloquead|suspendid|cancelaran tu cuenta|perderas|se cerrara tu cuenta|accion requerida|evita el bloqueo|antes de que sea tarde/,
    why: "Usa urgencia o amenaza de bloqueo para que actúes sin pensar. La prisa es la herramienta principal del estafador." },
  { id: "premio", category: "premio / dinero fácil", points: 22,
    re: /ganaste|has ganado|premio|sorteo|reclama tu|dinero gratis|bono gratis|iphone gratis|seleccionado para ganar/,
    why: "Promete un premio o dinero fácil que no pediste. Si no participaste en nada, no ganaste nada." },
  { id: "pago-anticipado", category: "pago por adelantado", points: 26,
    re: /(paga|deposita|transfiere|envia|manda)[^.]{0,50}(para (recibir|liberar|desbloquear|activar|reclamar|empezar|ingresar|trabajar)|cuota|impuesto|tramite|seguro del prestamo)|cuota de (activacion|liberacion)|pago de liberacion/,
    why: "Pide pagar algo primero para «liberar» un premio, préstamo o paquete. Ese pago nunca vuelve." },
  { id: "suplantacion", category: "se hace pasar por entidad", points: 14,
    re: /banco|yappy|banistmo|bgeneral|caja de ahorros|nequi|soporte tecnico|departamento de seguridad|equipo de seguridad|atencion al cliente|fiscalia/,
    why: "Se presenta como un banco o entidad oficial. Esos mensajes se confirman por la app o el número oficial, nunca desde el mismo mensaje." },
  { id: "gobierno", category: "se hace pasar por el gobierno", points: 18,
    re: /\b(css|dgi|mitradel|mides|bono solidario|subsidio|multa de transito|paz y salvo|seguro social)\b[^.]{0,60}(paga|debes|deuda|reclama|actualiza|verifica|entra|enlace|link|vence|suspend)/,
    why: "Usa el nombre de una institución del gobierno con deuda, bono o trámite que «vence». Esos trámites se hacen en el sitio oficial .gob.pa, nunca desde un enlace que te mandan." },
  { id: "dinero", category: "menciona tu dinero", points: 10,
    re: /cuenta|transferencia|deposito|pago|saldo|tarjeta|prestamo|credito|yappy|plin|sinpe|bizum/,
    why: "Habla de tu cuenta o tu dinero, el objetivo típico de estos fraudes." },
  { id: "secreto", category: "secreto / aislamiento", points: 22,
    re: /no le digas|no compartas esto|no cuentes|entre nosotros|es secreto|no llames al banco|no vayas al banco|no le digas a nadie|sin decirle/,
    why: "Te pide secreto o que no consultes con nadie. Una entidad real nunca te aísla de tu familia o del banco." },
  { id: "familiar", category: "familiar en apuros / número nuevo", points: 26,
    re: /(hola )?(mama|papa|abuela|abuelo|tia|tio|hijo|hija|amor)[^.]{0,60}(cambie (de )?numero|numero nuevo|este es mi (nuevo )?numero|se me (dano|rompio|perdio) el (celular|telefono)|necesito (dinero|una transferencia|un favor)|estoy en (problemas|apuros)|me robaron)/,
    why: "Patrón «hola mamá, cambié de número»: se hacen pasar por un familiar en apuros. Llama al número de siempre antes de enviar un centavo." },
  { id: "inversion", category: "inversión / trabajo milagroso", points: 24,
    re: /inversion|cripto|bitcoin|usdt|duplica tu dinero|ganancias garantizadas|rentabilidad garantizada|trabaja desde casa[^.]{0,30}gana|gana \$?\d+[^.]{0,20}(al dia|por dia|semana)|tareas[^.]{0,30}(comisiones|likes)|grupo de inversion/,
    why: "Promete ganancias seguras o dinero fácil por tareas/inversión. Ninguna inversión seria garantiza ganancias por WhatsApp." },
  { id: "empleo", category: "empleo falso", points: 22,
    re: /(empleo|trabajo|vacante)[^.]{0,50}(sin experiencia|desde casa|paga diaria|contratacion inmediata)|te (contratamos|seleccionamos)[^.]{0,40}(trabajo|empleo)|paga(r)? (el|un) (examen medico|uniforme|carnet) para (empezar|ingresar)/,
    why: "Oferta de empleo demasiado fácil o que pide pagar para empezar. Una empresa real nunca cobra por contratarte." },
  { id: "prestamo", category: "préstamo milagroso", points: 24,
    re: /prestamo (aprobado|preaprobado|inmediato|sin requisitos|sin garantia)|credito aprobado[^.]{0,40}(sin|inmediato)|desembolso inmediato|te prestamos hasta/,
    why: "Préstamo «aprobado» sin requisitos por mensaje: el truco es cobrarte un «seguro» o «trámite» y desaparecer." },
  { id: "soporte-remoto", category: "control remoto de tu equipo", points: 30,
    re: /anydesk|teamviewer|rustdesk|control remoto|comparte tu pantalla|instala[^.]{0,30}soporte|acceso remoto a tu (telefono|computadora|celular)/,
    why: "Pide controlar tu teléfono o computadora a distancia. Con eso ven tus claves y mueven tu dinero en vivo." },
  { id: "venta", category: "venta / comprobante falso", points: 22,
    re: /(ya te pague|ya hice la transferencia|te envie el pago)[^.]{0,60}(envia|manda|entrega|despacha)|comprobante de pago[^.]{0,40}(envia|entrega)|pago por adelantado para apartar/,
    why: "Patrón de venta falsa: «ya te pagué, envía el producto» con comprobante que puede ser falso. Confirma el dinero en tu cuenta, no en una captura." },
  { id: "descarga", category: "descargar app / archivo", points: 28,
    re: /descarga (la|esta|nuestra) (app|aplicacion)|instala (la|esta) app|\.apk|actualiza (tu|la) app desde|descarga el archivo|abre el adjunto/,
    why: "Pide instalar una app o archivo fuera de la tienda oficial. Esas apps roban claves y leen tus mensajes." },
  { id: "datos", category: "datos personales", points: 18,
    re: /(envia|manda|pasa|confirma|actualiza)[^.]{0,40}(cedula|pasaporte|foto de tu|selfie|huella|datos personales|datos bancarios)|foto de (tu|la) cedula/,
    why: "Pide foto de tu cédula u otros datos personales: con eso pueden abrir cuentas a tu nombre." },
  { id: "paquete", category: "paquete retenido", points: 20,
    re: /paquete (esta )?retenido|entrega (suspendida|retenida)|tu (paquete|envio|pedido)[^.]{0,40}(retenido|aduana|paga|impuesto)/,
    why: "«Paquete retenido, paga el impuesto»: las paqueterías no cobran así por mensaje con enlace. Revisa el rastreo en el sitio oficial que tú escribas." },
  { id: "qr", category: "código QR para pagar/recibir", points: 20,
    re: /escanea (el|este|tu) (codigo )?qr[^.]{0,50}(paga|recibe|verifica|confirma|desbloquea)|qr para (recibir|liberar) (tu|el) (pago|dinero|premio)/,
    why: "Te manda a escanear un QR para «recibir» dinero: un QR nunca deposita, solo cobra. Al escanearlo, el que paga eres tú." },
  { id: "enlace-accion", category: "entra al enlace y actúa", points: 16,
    re: /(entra|ingresa|haz clic|toca|abre|visita)[^.]{0,30}(enlace|link|aqui|este)|haz clic aqui|entra aqui|verifica aqui|actualiza aqui|confirma aqui/,
    why: "Te empuja a entrar a un enlace y hacer algo ahí (verificar, actualizar, confirmar): así capturan tus datos." },
];

// Combinaciones que casi confirman fraude aunque cada señal sola pese menos.
const COMBOS = [
  { needs: ["codigo", "enlace"], points: 18, why: "Combinación crítica: enlace + pedirte el código. Es el robo de cuenta clásico." },
  { needs: ["premio", "pago-anticipado"], points: 18, why: "Combinación crítica: premio que exige pagar primero. Estafa segura." },
  { needs: ["suplantacion", "enlace-falso"], points: 16, why: "Combinación crítica: dice ser una entidad pero el enlace no es su dominio oficial." },
  { needs: ["familiar", "dinero"], points: 14, why: "Combinación crítica: «familiar» con número nuevo pidiendo dinero." },
  { needs: ["urgencia", "codigo"], points: 12, why: "Combinación crítica: prisa + código. Quieren que lo entregues antes de pensar." },
  { needs: ["inversion", "secreto"], points: 14, why: "Combinación crítica: inversión milagrosa que además pide secreto. Así operan las pirámides." },
  { needs: ["descarga", "suplantacion"], points: 14, why: "Combinación crítica: una «entidad» pidiéndote instalar una app fuera de la tienda oficial." },
  { needs: ["prestamo", "pago-anticipado"], points: 16, why: "Combinación crítica: préstamo «aprobado» que exige pagar un seguro o trámite primero." },
  { needs: ["gobierno", "enlace-falso"], points: 14, why: "Combinación crítica: dice ser del gobierno pero el enlace no es .gob.pa." },
  { needs: ["empleo", "pago-anticipado"], points: 14, why: "Combinación crítica: empleo que cobra por adelantado para «empezar»." },
  { needs: ["soporte-remoto", "suplantacion"], points: 14, why: "Combinación crítica: un «soporte» que quiere controlar tu equipo: así vacían cuentas en vivo." },
];

const ACTIONS = {
  "PELIGRO": [
    "No toques el enlace ni descargues nada.",
    "No des códigos, claves ni datos de tarjeta a nadie.",
    "Bloquea y reporta el número/cuenta que te escribió.",
    "Avisa a un familiar: puede que también le estén escribiendo.",
    "Si ya diste datos o pagaste, llama ya a tu banco por el número oficial de tu tarjeta y pide bloquear la cuenta.",
  ],
  "SOSPECHOSO": [
    "No pagues ni des datos todavía.",
    "Confirma por el canal oficial: la app, el número de tu tarjeta o yendo en persona. Nunca desde el mismo mensaje.",
    "Si dice ser un familiar, llámalo al número de siempre o hazle una pregunta que solo él sepa.",
    "Pregúntale a alguien de confianza antes de actuar.",
  ],
  "PARECE SEGURO": [
    "No se ven señales claras de estafa en este texto.",
    "Igual verifica el remitente antes de pagar o dar datos: un mensaje puede parecer normal y venir de una cuenta robada.",
  ],
};

// Tipo probable de estafa, para que la familia entienda el truco de un vistazo.
const SCAM_TYPES = [
  [["familiar"], "Familiar falso («hola mamá, cambié de número»)"],
  [["soporte-remoto"], "Soporte técnico falso con control remoto"],
  [["codigo", "enlace"], "Robo de cuenta (enlace falso + código)"],
  [["premio", "pago-anticipado"], "Premio falso con pago por adelantado"],
  [["inversion"], "Inversión / pirámide falsa"],
  [["prestamo"], "Préstamo falso"],
  [["empleo"], "Empleo falso"],
  [["venta"], "Venta con comprobante falso"],
  [["gobierno"], "Suplantación de institución del gobierno"],
  [["descarga"], "App falsa que roba claves"],
  [["premio"], "Premio o sorteo falso"],
  [["codigo"], "Robo de código o clave"],
  [["suplantacion", "enlace"], "Suplantación de banco o entidad"],
  [["paquete"], "Paquete retenido falso"],
  [["qr"], "QR trampa"],
];

const VERIFY_QUESTIONS = {
  familiar: [
    "¿Llamaste al número de siempre de tu familiar (no al nuevo)?",
    "¿Te respondió una pregunta que solo él o ella sabe?",
    "¿Alguien más de la familia confirmó la historia?",
  ],
  entidad: [
    "¿Confirmaste en la app oficial o llamando al número de tu tarjeta?",
    "¿El enlace es exactamente el dominio oficial, letra por letra?",
    "¿Te están pidiendo un código? Un banco real nunca lo pide.",
  ],
  general: [
    "¿Conoces de verdad a quien te escribió, por un canal de siempre?",
    "¿Te meten prisa o secreto? Eso ya es una señal en sí.",
    "¿Alguien de confianza ya leyó el mensaje contigo?",
  ],
};

// Confianza calibrada y honesta: NO es una probabilidad inventada. Dice qué
// tan lejos está el puntaje del umbral y cuántas señales independientes hay.
function calibrate(score, verdict, signalCount, textLength) {
  const margin = verdict === "PELIGRO" ? score - 50
    : verdict === "SOSPECHOSO" ? Math.min(score - 25, 49 - score)
    : 25 - score;
  let level;
  if (verdict === "PARECE SEGURO" && signalCount === 0)
    level = textLength >= 60 ? "alta" : "media";
  else if (margin >= 20 && signalCount >= 3) level = "alta";
  else if (margin >= 10) level = "media-alta";
  else if (margin >= 4) level = "media";
  else level = "baja";
  const reason = verdict === "PARECE SEGURO" && signalCount === 0
    ? "No se detectó ninguna señal conocida en el texto. Eso no garantiza que sea seguro: una estafa bien escrita o una cuenta robada pueden no dejar señales."
    : `Hay ${signalCount} ${signalCount === 1 ? "señal" : "señales"} y el puntaje está a ${margin} ${margin === 1 ? "punto" : "puntos"} del umbral más cercano. La confianza describe la fuerza de las señales, no una probabilidad exacta.`;
  return { level, reason, margin, signalCount };
}

export function extractAmounts(text = "") {
  const found = String(text ?? "").match(/(?:\$|B\/\.|USD)\s?\d[\d.,]*/gi) || [];
  return [...new Set(found.map((a) => a.replace(/\s+/g, "").replace(/[.,]+$/, "")))].slice(0, 5);
}

export function analyzeMessage(text = "", options = {}) {
  const original = String(text ?? "");
  const t = deLeet(original);
  const signals = [];
  const fired = new Set();
  let score = 0;

  if (!normalize(original)) {
    const empty = {
      verdict: "PARECE SEGURO", score: 0, confidence: "baja",
      confidenceReason: "Sin texto no hay nada que analizar: pega el mensaje completo.",
      scamType: null, empty: true,
      signals: [signal("vacio", "sin datos", 0, "No pegaste ningún mensaje todavía.")],
      actions: ["Pega el mensaje completo, incluyendo el enlace si trae uno, y vuelve a analizar."],
      verifyQuestions: VERIFY_QUESTIONS.general,
      urls: [], amounts: [], language: "es", version: VERSION,
    };
    empty.familySummary = familySummary(empty);
    return empty;
  }

  for (const rule of RULES) {
    if (rule.re.test(t)) {
      fired.add(rule.id);
      score += rule.points;
      signals.push(signal(rule.id, rule.category, rule.points, rule.why));
    }
  }

  // Gritos tipográficos: muchas mayúsculas + exclamaciones empujan a actuar.
  const letters = original.replace(/[^A-Za-zÁÉÍÓÚÑ]/g, "");
  const capsRatio = letters.length ? letters.replace(/[^A-ZÁÉÍÓÚÑ]/g, "").length / letters.length : 0;
  if (letters.length >= 40 && capsRatio > 0.6 && /!{2,}|¡/.test(original)) {
    fired.add("gritos");
    score += 6;
    signals.push(signal("gritos", "tono de alarma", 6,
      "El mensaje grita (mayúsculas y exclamaciones) para alterarte y que actúes sin pensar."));
  }

  // Enlaces: se puntúa el peor enlace, no la suma de todos.
  const urls = extractUrls(original).map(checkUrl);
  if (urls.length) {
    fired.add("enlace");
    const worst = urls.reduce((a, b) => (b.score > a.score ? b : a));
    if (!worst.official && worst.score >= 18) fired.add("enlace-falso");
    score += worst.score;
    for (const s of worst.signals) signals.push(s);
    if (urls.length > 1)
      signals.push(signal("enlace", "enlace", 0,
        `El mensaje trae ${urls.length} enlaces; se puntuó el más riesgoso (${worst.host}).`));
  }

  for (const combo of COMBOS) {
    if (combo.needs.every((n) => fired.has(n))) {
      score += combo.points;
      signals.push(signal("combinacion", "combinación", combo.points, combo.why));
    }
  }

  score = Math.max(0, Math.min(100, score));
  const verdict = score >= 50 ? "PELIGRO" : score >= 25 ? "SOSPECHOSO" : "PARECE SEGURO";
  const positive = signals.filter((s) => s.points > 0);
  const conf = calibrate(score, verdict, positive.length, original.trim().length);

  let scamType = null;
  if (verdict !== "PARECE SEGURO") {
    for (const [needs, label] of SCAM_TYPES)
      if (needs.every((n) => fired.has(n))) { scamType = label; break; }
    if (!scamType && fired.has("enlace-falso")) scamType = "Enlace falso o suplantado";
  }

  signals.sort((a, b) => b.points - a.points);

  const result = {
    verdict, score,
    confidence: conf.level, confidenceReason: conf.reason,
    confidenceBasis: { margin: conf.margin, signalCount: conf.signalCount },
    scamType, empty: false,
    signals, actions: ACTIONS[verdict],
    verifyQuestions: fired.has("familiar") ? VERIFY_QUESTIONS.familiar
      : (fired.has("suplantacion") || fired.has("gobierno")) ? VERIFY_QUESTIONS.entidad
      : VERIFY_QUESTIONS.general,
    urls: urls.map(({ url, host, score: s, official, verdict: v, domain }) =>
      ({ url, host, score: s, official, verdict: v, domain })),
    amounts: extractAmounts(original),
    source: options.source || "texto",
    language: "es", version: VERSION,
  };
  result.familySummary = familySummary(result);
  return result;
}

// Resumen de 2–3 frases para reenviar a la familia (modo familia).
export function familySummary(result) {
  if (!result || result.empty)
    return "Todavía no hay mensaje que revisar. Pégalo completo y CENTINELA te dice si parece estafa.";
  const top = (result.signals || []).find((s) => s.points > 0);
  const head = result.verdict === "PELIGRO"
    ? "🔴 PELIGRO: esto casi seguro es una estafa. No toques nada ni des códigos."
    : result.verdict === "SOSPECHOSO"
      ? "🟠 SOSPECHOSO: huele a estafa. No pagues ni des datos hasta confirmar por el canal oficial."
      : "🟢 PARECE SEGURO: no se ven señales claras de estafa, pero igual verifica quién te escribió antes de pagar.";
  const parts = [head];
  if (result.scamType) parts.push(`Tipo probable: ${result.scamType}.`);
  if (top && result.verdict !== "PARECE SEGURO") parts.push(top.why);
  const action = result.verdict === "PARECE SEGURO" ? result.actions?.[1] : result.actions?.[0];
  if (action) parts.push(`Qué hacer: ${action}`);
  return parts.join(" ");
}

// Texto corto y compartible (WhatsApp familiar, respuesta de otro agente).
export function explainVerdict(result, options = {}) {
  if (!result || !result.verdict) return "Sin resultado todavía.";
  if (options.family) return `CENTINELA: ${result.familySummary || familySummary(result)}`;
  const top = (result.signals || []).filter((s) => s.points > 0).slice(0, 3);
  const lines = [`CENTINELA: ${result.verdict} (${result.score}/100)`];
  if (result.scamType) lines.push(`Tipo probable: ${result.scamType}`);
  for (const s of top) lines.push(`• ${s.why}`);
  if (result.actions?.[0]) lines.push(`Qué hacer: ${result.actions[0]}`);
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Entradas del núcleo compartido (MACHINE AGE): captura de pantalla (OCR),
// nota de voz transcrita y lotes. Mismo motor, distinta puerta de entrada.
// ---------------------------------------------------------------------------

// Limpia texto que viene de OCR: enlaces partidos por espacios, hxxp, etc.
export function cleanOcrText(text = "") {
  return String(text ?? "")
    .replace(/\bhxxps?\b/gi, (m) => m.toLowerCase().replace("xx", "tt"))
    .replace(/(\b[a-z0-9-]+)\s*\.\s*(com|net|org|pa|co|xyz|top|click|link|online|site|info|live|me|io|app)\b/gi, "$1.$2")
    .replace(/(https?:\/\/)\s+/gi, "$1")
    .replace(/[|]/g, "I")
    .replace(/\s+/g, " ")
    .trim();
}

export function analyzeOcrText(text = "") {
  return analyzeMessage(cleanOcrText(text), { source: "captura-ocr" });
}

export function analyzeTranscript(text = "") {
  // Una nota de voz transcrita pierde el enlace visible, pero conserva las
  // tácticas: urgencia, secreto, código, familiar en apuros.
  return analyzeMessage(text, { source: "nota-de-voz" });
}

export function analyzeMany(texts = []) {
  return (Array.isArray(texts) ? texts : []).map((t) => analyzeMessage(t));
}

// Estadísticas del historial local (la UI lo guarda solo en el navegador).
export function summarizeHistory(entries = []) {
  const list = Array.isArray(entries) ? entries : [];
  const counts = { "PELIGRO": 0, "SOSPECHOSO": 0, "PARECE SEGURO": 0 };
  for (const e of list) if (e && counts[e.verdict] !== undefined) counts[e.verdict]++;
  const total = counts["PELIGRO"] + counts["SOSPECHOSO"] + counts["PARECE SEGURO"];
  return {
    total, counts,
    dangerShare: total ? Math.round((counts["PELIGRO"] / total) * 100) : 0,
    lastVerdict: list[0]?.verdict ?? null,
  };
}

// Ejemplos precargados compartidos por la UI y las pruebas: cada uno declara
// el veredicto esperado, así un cambio de reglas que los rompa se nota.
export const EXAMPLES = [
  { id: "banco", label: "🏦 Banco falso", expected: "PELIGRO",
    text: "BANCO GENERAL: Su cuenta Yappy será bloqueada hoy por actividad inusual. Verifique inmediatamente en https://yappy-seguro.xyz/validar e ingrese su código de seguridad. No le diga a nadie." },
  { id: "premio", label: "🎁 Premio falso", expected: "PELIGRO",
    text: "¡FELICIDADES! Ganaste un iPhone 16 en nuestro sorteo. Para reclamar tu premio paga la cuota de liberación de $15 en bit.ly/premio-hoy. Última oportunidad, vence hoy." },
  { id: "mama", label: "👩 «Hola mamá»", expected: "PELIGRO",
    text: "Hola mamá, cambié de número, se me dañó el celular. Necesito que me transfieras $200 urgente para un pago, por favor no le digas a papá." },
  { id: "paquete", label: "📦 Paquete retenido", expected: "PELIGRO",
    text: "Correos: su paquete está retenido. Paga el impuesto de envío aquí: correos-panama.click/pagar antes de que venza hoy." },
  { id: "inversion", label: "📈 Inversión milagrosa", expected: "PELIGRO",
    text: "Grupo de inversión: duplica tu dinero con USDT, ganancias garantizadas. Deposita hoy y no le digas a nadie, es secreto." },
  { id: "prestamo", label: "💸 Préstamo aprobado", expected: "PELIGRO",
    text: "¡Préstamo aprobado sin requisitos por $2,000! Desembolso inmediato. Solo paga el seguro del préstamo de $40 para liberar tu dinero hoy." },
  { id: "sospechoso", label: "🟠 Aviso raro", expected: "SOSPECHOSO",
    text: "Aviso urgente: detectamos un movimiento raro en tu cuenta. Llámanos hoy mismo para revisarlo." },
  { id: "normal", label: "✅ Mensaje normal", expected: "PARECE SEGURO",
    text: "Hola, soy Ana de la UTP. Nos vemos mañana a las 10 en la biblioteca para estudiar el examen de matemática. Trae tu cuaderno." },
];
