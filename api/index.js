const { buildLogEntry, logVisit, renderPage } = require("../app");

module.exports = (req, res) => {
  if (req.method === "GET") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(200).send(renderPage());
    return;
  }

  if (req.method === "POST") {
    const payload = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const logEntry = {
      ...buildLogEntry(req.headers, null),
      clientPayload: payload,
      latitude: payload?.coords?.latitude ?? null,
      longitude: payload?.coords?.longitude ?? null,
      accuracy: payload?.coords?.accuracy ?? null
    };

    logVisit(logEntry);
    res.status(204).end();
    return;
  }

  res.status(405).send("Method not allowed");
};
