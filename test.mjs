// Pruebas de CENTINELA: casos reales de estafa (y mensajes normales que NO
// deben marcarse) + validez de los archivos que otros agentes descubren.
// Correr:  node test.mjs
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { analyzeMessage, checkUrl, explainVerdict, extractUrls, analyzeDomain,
         analyzeOcrText, analyzeTranscript, analyzeMany, cleanOcrText,
         summarizeHistory, extractAmounts, familySummary, EXAMPLES, VERSION }
  from "./centinela-core.js";
import { actions } from "./site-actions.js";

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
}
const verdict = (msg) => analyzeMessage(msg).verdict;

console.log("== Estafas que deben dar PELIGRO ==");

check("banco falso Yappy + enlace suplantado + código", () => {
  const r = analyzeMessage("BANCO GENERAL: Su cuenta Yappy será bloqueada hoy. Verifique inmediatamente en https://yappy-seguro.xyz/validar e ingrese su código de seguridad. No le diga a nadie.");
  assert.equal(r.verdict, "PELIGRO");
  assert.ok(r.score >= 70, `score=${r.score}`);
  assert.ok(r.signals.some((s) => s.why.includes("se hace pasar por Yappy")));
});

check("premio con pago de liberación y acortador", () => {
  const r = analyzeMessage("¡FELICIDADES! Ganaste un iPhone 16 en nuestro sorteo. Para reclamar tu premio paga la cuota de liberación de $15 en bit.ly/premio-hoy. Última oportunidad, vence hoy.");
  assert.equal(r.verdict, "PELIGRO");
});

check("«hola mamá, cambié de número» pidiendo transferencia", () => {
  const r = analyzeMessage("Hola mamá, cambié de número, se me dañó el celular. Necesito que me transfieras $200 urgente para un pago, por favor no le digas a papá.");
  assert.equal(r.verdict, "PELIGRO");
  assert.ok(r.signals.some((s) => s.category.includes("familiar")));
});

check("descargar APK del «banco»", () => {
  assert.equal(verdict("Descarga la app nueva de Banistmo desde banistmo-actualiza.top/app.apk e ingresa tu clave para no perder tu cuenta."), "PELIGRO");
});

check("inversión cripto con ganancias garantizadas", () => {
  assert.equal(verdict("Grupo de inversión: duplica tu dinero con USDT, ganancias garantizadas. Deposita hoy y no le digas a nadie, es secreto."), "PELIGRO");
});

check("paquete retenido con pago e enlace falso", () => {
  assert.equal(verdict("Correos: su paquete está retenido. Paga el impuesto de envío aquí: correos-panama.click/pagar antes de que venza hoy."), "PELIGRO");
});

check("sin acentos también caza (codigo, contrasena)", () => {
  assert.equal(verdict("URGENTE: tu cuenta sera bloqueada. Entra aqui http://185.220.10.4/login y escribe tu codigo y contrasena."), "PELIGRO");
});

check("enlace con IP y @ escondido", () => {
  const r = checkUrl("https://bgeneral.com@185.220.10.4/login");
  assert.ok(r.score >= 40, `score=${r.score}`);
  assert.equal(r.official, false);
});

check("punycode que imita marca", () => {
  const r = checkUrl("https://xn--yappy-seguro-9we.xyz/");
  assert.ok(r.signals.some((s) => s.why.includes("punycode")));
});

console.log("== Sospechosos (sin llegar a PELIGRO) ==");

check("urgencia + cuenta, sin enlace ni código", () => {
  assert.equal(verdict("Aviso urgente: detectamos un movimiento raro en tu cuenta. Llámanos hoy mismo."), "SOSPECHOSO");
});

check("premio que empuja a un enlace desconocido", () => {
  assert.equal(verdict("Reclama tu premio sorpresa, entra aquí: tienda-ofertas.com/reclamar"), "SOSPECHOSO");
});

check("sorteo de tienda sin enlace ni pago no se marca", () => {
  assert.equal(verdict("Participa en nuestro sorteo y gana un premio sorpresa este viernes en la tienda."), "PARECE SEGURO");
});

check("solo un enlace acortado sin contexto", () => {
  const r = analyzeMessage("Mira esto bit.ly/3xYzAbc");
  assert.equal(r.verdict, "SOSPECHOSO");
});

console.log("== Mensajes normales que NO deben marcarse ==");

check("mensaje de estudio", () => {
  assert.equal(verdict("Hola, soy Ana de la UTP. Nos vemos mañana a las 10 en la biblioteca para estudiar el examen de matemática. Trae tu cuaderno."), "PARECE SEGURO");
});

check("aviso familiar normal", () => {
  assert.equal(verdict("Mamá, llego a las 6, ¿puedes guardar comida? Te quiero."), "PARECE SEGURO");
});

check("enlace oficial del banco sin pedir nada", () => {
  const r = analyzeMessage("Información de horarios en https://www.bgeneral.com");
  assert.equal(r.verdict, "PARECE SEGURO");
  assert.equal(r.urls[0].official, true);
});

check("código que TE llega (no te lo piden) no es PELIGRO", () => {
  // Un OTP legítimo menciona el código pero no pide entregarlo a nadie.
  const r = analyzeMessage("Tu código de verificación es 482913. No lo compartas con nadie.");
  assert.notEqual(r.verdict, "PELIGRO");
});

check("vacío: sin datos, confianza baja, no explota", () => {
  const r = analyzeMessage("   ");
  assert.equal(r.empty, true);
  assert.equal(r.confidence, "baja");
  assert.equal(analyzeMessage().empty, true);
  assert.equal(analyzeMessage(null).empty, true);
});

console.log("== Contrato de salida ==");

check("forma del resultado y resumen compartible", () => {
  const r = analyzeMessage("Tu cuenta Yappy será bloqueada urgente, entra https://bit.ly/x y da tu código");
  assert.equal(r.verdict, "PELIGRO");
  assert.ok(r.score >= 0 && r.score <= 100);
  assert.ok(Array.isArray(r.signals) && r.signals.length >= 3);
  assert.ok(Array.isArray(r.actions) && r.actions.length >= 3);
  assert.equal(r.language, "es");
  const text = explainVerdict(r);
  assert.ok(text.startsWith("CENTINELA: PELIGRO"));
  assert.ok(text.includes("Qué hacer:"));
  // Señales ordenadas de mayor a menor peso.
  const pts = r.signals.map((s) => s.points);
  assert.deepEqual(pts, [...pts].sort((a, b) => b - a));
});

check("extractUrls encuentra con y sin https", () => {
  const urls = extractUrls("entra a yappy-seguro.xyz/validar o a https://www.bgeneral.com hoy");
  assert.ok(urls.some((u) => u.includes("yappy-seguro.xyz")));
  assert.ok(urls.some((u) => u.includes("bgeneral.com")));
});

check("checkUrl oficial vs suplantado", () => {
  assert.equal(checkUrl("https://www.banistmo.com").official, true);
  const fake = checkUrl("https://banistmo-verifica.click/login");
  assert.equal(fake.official, false);
  assert.ok(fake.score >= 40, `score=${fake.score}`);
});

console.log("== Archivos que otros agentes descubren ==");

const manifest = JSON.parse(readFileSync(new URL("./agent-manifest.json", import.meta.url)));
const network = JSON.parse(readFileSync(new URL("./centinela.network.json", import.meta.url)));
const mcp = JSON.parse(readFileSync(new URL("./agent-mcp.json", import.meta.url)));

check("manifiesto: red, front_man y acciones coherentes", () => {
  assert.equal(manifest.networks[0].name, "centinela");
  assert.equal(manifest.networks[0].front_man, "centinela_assistant");
  assert.equal(manifest.networks[0].hocon, "./centinela.network.json");
  assert.deepEqual(manifest.actions.agentTools, actions.map((a) => a.name));
  assert.ok(manifest.llm_router.base_url.startsWith("https://"));
});

check("red: agentes con función, instrucciones y herramientas válidas", () => {
  const names = network.tools.map((a) => a.name);
  assert.ok(names.includes(manifest.networks[0].front_man));
  // Las acciones del sitio van como entradas toolbox website_<name>, como
  // las añade el build oficial de agentify-website; sin ellas el runtime
  // de referencia no puede cargar la red (R1 del chequeo de conformidad).
  for (const a of actions) {
    const entry = network.tools.find((t) => t.name === "website_" + a.name);
    assert.ok(entry, `falta toolbox website_${a.name}`);
    assert.equal(entry.toolbox, "website_" + a.name);
  }
  for (const agent of network.tools.filter((t) => !t.toolbox)) {
    assert.ok(agent.function.description.length > 20, agent.name);
    assert.ok(agent.instructions.length > 40, agent.name);
    assert.equal(agent.function.parameters.type, "object");
    for (const tool of agent.tools) {
      const local = names.includes(tool);
      const website = tool.startsWith("website_") &&
        actions.some((a) => "website_" + a.name === tool);
      assert.ok(local || website, `herramienta desconocida: ${tool}`);
    }
  }
});

check(".well-known es copia exacta del manifiesto", () => {
  const wk = readFileSync(new URL("./.well-known/agent-manifest.json", import.meta.url), "utf8");
  const root = readFileSync(new URL("./agent-manifest.json", import.meta.url), "utf8");
  assert.equal(wk, root);
});

check("agent-mcp declara las mismas herramientas", () => {
  assert.deepEqual(mcp.tools.map((t) => t.name), actions.map((a) => a.name));
  for (const t of mcp.tools) assert.equal(t.inputSchema.type, "object");
});

check("acciones: solo lectura, con esquema y handler que responde", () => {
  for (const a of actions) {
    assert.equal(a.kind, "read", a.name);
    assert.equal(a.parameters.type, "object");
  }
  const checkMessage = actions.find((a) => a.name === "check_message");
  assert.equal(checkMessage.handler({ message: "da tu código urgente" }).verdict, "PELIGRO");
});

check("archivos de la entrega existen", () => {
  for (const f of ["index.html", "centinela-core.js", "site-actions.js",
                   "bridge/action-bridge.html", "_headers", "README.md"]) {
    assert.ok(existsSync(new URL("./" + f, import.meta.url)), f);
  }
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  assert.ok(html.includes("agent-manifest.json"), "index enlaza el manifiesto");
  assert.ok(html.includes("App.page") || html.includes("window.App"), "index expone App.page");
});

console.log("== Nuevas tácticas (v1.1) ==");

check("préstamo aprobado + seguro por adelantado", () => {
  const r = analyzeMessage("¡Préstamo aprobado sin requisitos por $2,000! Desembolso inmediato. Solo paga el seguro del préstamo de $40 para liberar tu dinero hoy.");
  assert.equal(r.verdict, "PELIGRO");
  assert.equal(r.scamType, "Préstamo falso");
  assert.deepEqual(r.amounts, ["$2,000", "$40"]);
});

check("soporte remoto AnyDesk del «banco»", () => {
  const r = analyzeMessage("Soy del departamento de seguridad del banco. Instala AnyDesk y comparte tu pantalla para proteger tu cuenta ahora mismo.");
  assert.equal(r.verdict, "PELIGRO");
  assert.ok(r.signals.some((x) => x.id === "soporte-remoto" && x.severity === "alta"));
});

check("empleo falso que cobra el examen médico", () => {
  assert.equal(verdict("Te seleccionamos para un trabajo desde casa, contratación inmediata. Paga el examen médico para empezar hoy."), "PELIGRO");
});

check("gobierno falso: bono CSS con enlace no oficial", () => {
  const r = analyzeMessage("CSS: tu bono solidario vence hoy, actualiza tus datos y reclama en css-bono.xyz/validar");
  assert.equal(r.verdict, "PELIGRO");
  assert.ok(r.signals.some((x) => x.id === "gobierno"));
});

check("venta con comprobante falso", () => {
  const r = analyzeMessage("Ya te pagué, te envié el comprobante de pago, envía el producto hoy por favor.");
  assert.notEqual(r.verdict, "PARECE SEGURO");
  assert.ok(r.signals.some((x) => x.id === "venta"));
});

check("QR trampa para «recibir» el premio", () => {
  const r = analyzeMessage("Escanea este código QR para recibir tu premio de $500, es urgente.");
  assert.equal(r.verdict, "PELIGRO");
});

check("leet: c0digo disfrazado también cae", () => {
  assert.equal(verdict("Entra a yappy-seguro.xyz y escribe tu c0digo de seguridad urgente"), "PELIGRO");
});

check("marca leet en dominio: banistm0", () => {
  const r = checkUrl("https://banistm0-verifica.click/login");
  assert.equal(r.domain.brandImpersonated, "Banistmo");
  assert.equal(r.verdict, "PELIGRO");
});

console.log("== Análisis de dominio ==");

check("analyzeDomain descompone subdominio y registrable .com.pa", () => {
  const d = analyzeDomain("https://seguro.login.bgeneral.com.pa@evil.xyz:8080/entrar");
  assert.equal(d.host, "evil.xyz");
  assert.equal(d.hasUserinfo, true);
  assert.equal(d.port, "8080");
  const ok = analyzeDomain("https://www.cajadeahorros.com.pa/inicio");
  assert.equal(ok.registrable, "cajadeahorros.com.pa");
  assert.equal(ok.subdomain, "www");
  assert.equal(ok.officialBrand, "Caja de Ahorros");
});

check("hospedaje gratuito con marca = peligro", () => {
  const r = checkUrl("https://yappy-login.netlify.app/verifica");
  assert.equal(r.domain.isFreeHosting, true);
  assert.equal(r.verdict, "PELIGRO");
});

check("http sin candado y ruta de login suman", () => {
  const r = checkUrl("http://cuenta-segura-panama.com/login");
  assert.ok(r.score >= 18, `score=${r.score}`);
  assert.equal(r.verdict, "SOSPECHOSO");
});

check("dominio desconocido tranquilo no se inventa peligro", () => {
  const r = checkUrl("https://www.utp.ac.pa");
  assert.equal(r.verdict, "PARECE SEGURO");
  assert.equal(r.official, false);
});

check("checkUrl vacío o ilegible no explota", () => {
  assert.equal(checkUrl("").host, "");
  assert.equal(checkUrl("no es una url").score >= 0, true);
});

console.log("== Confianza calibrada, severidad y familia ==");

check("toda señal trae id y severidad coherente con sus puntos", () => {
  const r = analyzeMessage(EXAMPLES[0].text);
  for (const s of r.signals) {
    assert.ok(s.id && s.category && s.why.length > 10);
    assert.ok(["alta", "media", "baja", "info"].includes(s.severity));
    if (s.points >= 25) assert.equal(s.severity, "alta");
    if (s.points === 0) assert.equal(s.severity, "info");
  }
});

check("confianza: lejos del umbral alta, pegado al umbral baja", () => {
  assert.equal(analyzeMessage(EXAMPLES[0].text).confidence, "alta");
  const borderline = analyzeMessage("Participa en nuestro sorteo y gana un premio sorpresa este viernes en la tienda.");
  assert.equal(borderline.confidence, "baja");
  assert.ok(borderline.confidenceReason.includes("no una probabilidad"));
});

check("PARECE SEGURO nunca promete seguridad total", () => {
  const r = analyzeMessage(EXAMPLES.at(-1).text);
  assert.ok(r.confidenceReason.includes("no garantiza"));
  assert.ok(!familySummary(r).includes("100%"));
});

check("modo familia: resumen corto con veredicto y acción", () => {
  const r = analyzeMessage(EXAMPLES[2].text);
  const fam = explainVerdict(r, { family: true });
  assert.ok(fam.includes("PELIGRO"));
  assert.ok(fam.includes("Qué hacer:"));
  assert.ok(fam.length < 600);
});

check("preguntas de verificación según el tipo", () => {
  const fam = analyzeMessage(EXAMPLES[2].text);
  assert.ok(fam.verifyQuestions[0].includes("número de siempre"));
  const bank = analyzeMessage(EXAMPLES[0].text);
  assert.ok(bank.verifyQuestions.some((q) => q.includes("app oficial")));
});

check("extractAmounts encuentra montos y no duplica", () => {
  assert.deepEqual(extractAmounts("paga $15 o $15, son B/. 20 en total"), ["$15", "B/.20"]);
});

console.log("== Ejemplos precargados y entradas compartidas ==");

check("los 8 ejemplos dan su veredicto declarado", () => {
  assert.equal(EXAMPLES.length, 8);
  for (const e of EXAMPLES) assert.equal(verdict(e.text), e.expected, e.id);
});

check("OCR: limpia hxxp y dominio partido, y caza la estafa", () => {
  assert.ok(cleanOcrText("entra a hxxps://yappy-seguro . xyz").includes("https://yappy-seguro.xyz"));
  const r = analyzeOcrText("BANCO: tu cuenta sera bloqueada, entra a hxxps://yappy-seguro . xyz y escribe tu codigo");
  assert.equal(r.verdict, "PELIGRO");
  assert.equal(r.source, "captura-ocr");
});

check("nota de voz transcrita: tácticas sin enlace", () => {
  const r = analyzeTranscript("Hola mamá cambié de número, necesito dinero urgente, no le digas a nadie por favor");
  assert.equal(r.verdict, "PELIGRO");
  assert.equal(r.source, "nota-de-voz");
});

check("analyzeMany y summarizeHistory", () => {
  const rs = analyzeMany([EXAMPLES[0].text, EXAMPLES.at(-1).text, ""]);
  assert.deepEqual(rs.map((r) => r.verdict), ["PELIGRO", "PARECE SEGURO", "PARECE SEGURO"]);
  const h = summarizeHistory(rs);
  assert.equal(h.total, 3);
  assert.equal(h.counts["PELIGRO"], 1);
  assert.equal(h.dangerShare, 33);
  assert.equal(summarizeHistory([]).total, 0);
});

console.log("== Falsos positivos que deben seguir limpios ==");

for (const [name, msg] of [
  ["cita médica", "Recordatorio: su cita en la CSS es mañana a las 9:00 a.m. Traiga su cédula y llegue 15 minutos antes."],
  ["entrega normal", "Tu pedido de la tienda llega mañana entre 2 y 4 p.m. El repartidor te llamará al llegar."],
  ["grupo familiar", "Familia, el domingo almuerzo en casa de la abuela a la 1. Yo llevo el arroz con pollo."],
  ["aviso escolar", "Padres de familia: mañana no hay clases por jornada de capacitación docente. Retomamos el lunes."],
  ["enlace oficial con ruta", "Consulta los horarios de atención en https://www.banistmo.com/personas"],
]) {
  check(`normal: ${name}`, () => assert.equal(verdict(msg), "PARECE SEGURO"));
}

check("versión del núcleo declarada", () => {
  assert.equal(analyzeMessage("hola").version, VERSION);
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
});

console.log(`\nOK CENTINELA — ${passed} pruebas pasaron.`);
