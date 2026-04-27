module.exports = async function handler(request, response) {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (request.method === "OPTIONS") {
    response.status(204).end();
    return;
  }

  if (request.method !== "POST") {
    response.status(405).json({ error: "Use POST /api/chat" });
    return;
  }

  const apiKey = process.env.AI_API_KEY;
  const targetEndpoint = process.env.AI_TARGET_ENDPOINT || "https://ark.cn-beijing.volces.com/api/v3/chat/completions";

  if (!apiKey) {
    response.status(500).json({ error: "Missing AI_API_KEY environment variable" });
    return;
  }

  try {
    const upstream = await fetch(targetEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(request.body),
    });

    const text = await upstream.text();
    response.status(upstream.status);
    response.setHeader("Content-Type", upstream.headers.get("content-type") || "application/json; charset=utf-8");
    response.send(text);
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
};
