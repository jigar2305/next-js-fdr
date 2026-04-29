const http = require("http");
const { buildLogEntry, logVisit, renderPage } = require("./app");

const PORT = process.env.PORT || 3000;

function collectRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1e6) {
        req.destroy();
        reject(new Error("Request body too large"));
      }
    });

    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(renderPage());
    return;
  }

  if (req.method === "POST" && req.url === "/location") {
    try {
      const body = await collectRequestBody(req);
      const payload = JSON.parse(body);
      const logEntry = {
        ...buildLogEntry(req.headers, req.socket.remoteAddress),
        clientPayload: payload,
        latitude: payload?.coords?.latitude ?? null,
        longitude: payload?.coords?.longitude ?? null,
        accuracy: payload?.coords?.accuracy ?? null
      };

      logVisit(logEntry);
      res.writeHead(204);
      res.end();
    } catch (error) {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false }));
    }
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
