const http = require("http");
const https = require("https");

const PORT = Number(process.env.PORT || 8787);
const TARGET_ENDPOINT = process.env.AI_TARGET_ENDPOINT || "https://api.openai.com/v1/chat/completions";
const API_KEY = process.env.AI_API_KEY || "";
const httpAgent = new http.Agent({ keepAlive: true });
const httpsAgent = new https.Agent({ keepAlive: true });

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", chunk => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error("Request body too large"));
        request.destroy();
      }
    });
    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

function proxyToAI(body, incomingAuth) {
  return new Promise((resolve, reject) => {
    const target = new URL(TARGET_ENDPOINT);
    const client = target.protocol === "http:" ? http : https;
    const agent = target.protocol === "http:" ? httpAgent : httpsAgent;
    const auth = API_KEY ? `Bearer ${API_KEY}` : incomingAuth;

    const request = client.request(
      {
        method: "POST",
        hostname: target.hostname,
        port: target.port || (target.protocol === "http:" ? 80 : 443),
        path: `${target.pathname}${target.search}`,
        agent,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          ...(auth ? { Authorization: auth } : {}),
        },
      },
      response => {
        let responseBody = "";
        response.on("data", chunk => {
          responseBody += chunk;
        });
        response.on("end", () => {
          resolve({
            status: response.statusCode || 500,
            body: responseBody,
          });
        });
      }
    );

    request.on("error", reject);
    request.write(body);
    request.end();
  });
}

const server = http.createServer(async (request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return;
  }

  if (request.method !== "POST" || request.url !== "/v1/chat/completions") {
    response.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({ error: "Use POST /v1/chat/completions" }));
    return;
  }

  try {
    const startedAt = Date.now();
    const body = await readBody(request);
    const result = await proxyToAI(body, request.headers.authorization || "");
    console.log(`${request.method} ${request.url} -> ${result.status} ${Date.now() - startedAt}ms`);
    response.writeHead(result.status, { "Content-Type": "application/json; charset=utf-8" });
    response.end(result.body);
  } catch (error) {
    response.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({ error: error.message }));
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`AI proxy listening on http://127.0.0.1:${PORT}/v1/chat/completions`);
  console.log(`Forwarding to ${TARGET_ENDPOINT}`);
});
