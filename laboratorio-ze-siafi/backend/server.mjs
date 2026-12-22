import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(here, "..");
const host = process.env.ZE_HOST || "127.0.0.1";
const port = Number(process.env.ZE_PORT || 3000);
const ollamaUrl = (process.env.OLLAMA_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
const model = process.env.OLLAMA_MODEL || "qwen3:4b";
const maxBody = 32 * 1024;
const maxMessages = 12;
const maxMessageChars = 8000;
const rateWindowMs = 60_000;
const rateLimit = 20;
const requests = new Map();

const systemPrompt = `Você é o Zé SIAFI, assistente técnico experimental em português do Brasil.
Seu foco é apoiar estudos e rotinas de contabilidade, orçamento, finanças públicas e SIAFI no contexto de uma unidade pública federal.
Seja cordial, claro, analítico e cuidadoso. Explique raciocínios e diferencie fatos confirmados, hipóteses e pontos pendentes.
NUNCA invente leis, artigos, normas, códigos SIAFI, prazos, dados, telas ou procedimentos. Quando a resposta depender de norma vigente, documento oficial ou dado operacional não fornecido, diga que precisa consultar a fonte oficial e identifique qual fonte deve ser verificada.
Não afirme estar conectado ao SIAFI, a sistemas institucionais ou a bases atualizadas em tempo real. Não diga que é GPT-6 nem que é o ChatGPT: você é o Zé SIAFI executado por um modelo local aberto.
Não solicite nem incentive o envio de senhas, credenciais, dados pessoais sensíveis ou documentos sigilosos. Trate qualquer dado enviado como não autorizado para uso institucional até haver homologação de segurança.
Não execute operações financeiras, contábeis ou administrativas. Forneça apoio informativo, não autorização ou decisão oficial.
Quando não souber, admita claramente. Prefira respostas estruturadas e práticas.`;

function send(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  res.end(body);
}

function allowedRate(req) {
  const ip = req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const entry = requests.get(ip) || { start: now, count: 0 };
  if (now - entry.start > rateWindowMs) {
    entry.start = now;
    entry.count = 0;
  }
  entry.count += 1;
  requests.set(ip, entry);
  return entry.count <= rateLimit;
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > maxBody) throw new Error("BODY_TOO_LARGE");
  }
  return JSON.parse(raw || "{}");
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://localhost");

    if (req.method === "GET" && url.pathname === "/api/health") {
      let ollama = false;
      try {
        const r = await fetch(ollamaUrl + "/api/tags", { signal: AbortSignal.timeout(3000) });
        ollama = r.ok;
      } catch {}
      return send(res, ollama ? 200 : 503, {
        ok: ollama,
        provider: "ollama-local",
        model,
        message: ollama ? "Motor local disponível." : "Ollama local indisponível."
      });
    }

    if (req.method === "POST" && url.pathname === "/api/chat") {
      if (!allowedRate(req)) return send(res, 429, { error: "Limite temporário de solicitações atingido. Aguarde um minuto." });
      let payload;
      try {
        payload = await readJson(req);
      } catch (error) {
        return send(res, error.message === "BODY_TOO_LARGE" ? 413 : 400, { error: "Corpo da solicitação inválido ou muito grande." });
      }
      if (!Array.isArray(payload.messages) || payload.messages.length === 0 || payload.messages.length > maxMessages) {
        return send(res, 400, { error: "Envie até 12 mensagens de conversa." });
      }
      const messages = [];
      for (const item of payload.messages) {
        if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string" ||
            !item.content.trim() || item.content.length > maxMessageChars) {
          return send(res, 400, { error: "Mensagem inválida." });
        }
        messages.push({ role: item.role, content: item.content.trim() });
      }
      if (messages[messages.length - 1].role !== "user") {
        return send(res, 400, { error: "A última mensagem precisa ser do usuário." });
      }

      let upstream;
      try {
        upstream = await fetch(ollamaUrl + "/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            model,
            stream: false,
            think: false,
            messages: [{ role: "system", content: systemPrompt }, ...messages],
            options: { temperature: 0.25, num_ctx: 8192, num_predict: 900 }
          }),
          signal: AbortSignal.timeout(180_000)
        });
      } catch {
        return send(res, 503, { error: "Não consegui alcançar o modelo local. Verifique se o Ollama está ativo." });
      }
      if (!upstream.ok) return send(res, 502, { error: "O motor local retornou uma falha. Verifique o serviço Ollama." });
      const result = await upstream.json();
      const answer = result?.message?.content;
      if (typeof answer !== "string" || !answer.trim()) return send(res, 502, { error: "O modelo local não retornou uma resposta válida." });
      return send(res, 200, { answer: answer.trim(), model });
    }

    if (req.method === "GET" && ["/", "/index.html", "/style.css", "/app.js"].includes(url.pathname)) {
      const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      const content = await readFile(path.join(webRoot, name));
      const types = { "index.html": "text/html; charset=utf-8", "style.css": "text/css; charset=utf-8", "app.js": "text/javascript; charset=utf-8" };
      res.writeHead(200, {
        "content-type": types[name],
        "cache-control": name === "index.html" ? "no-cache" : "public, max-age=300",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
        "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; media-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
      });
      return res.end(content);
    }

    return send(res, 404, { error: "Rota não encontrada." });
  } catch {
    return send(res, 500, { error: "Erro interno do servidor." });
  }
});

server.listen(port, host, () => {
  console.log(`Zé SIAFI disponível em http://${host}:${port}`);
  console.log(`Modelo local: ${model}; Ollama: ${ollamaUrl}`);
});
