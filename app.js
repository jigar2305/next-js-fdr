const fs = require("fs");
const path = require("path");

const LOG_FILE = path.join(__dirname, "locations.log");

function getClientIp(headers, fallbackIp) {
  const forwarded = headers["x-forwarded-for"] || headers["x-vercel-forwarded-for"];
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  return fallbackIp || headers["x-real-ip"] || "unknown";
}

function buildLogEntry(headers, fallbackIp) {
  return {
    timestamp: new Date().toISOString(),
    ip: getClientIp(headers, fallbackIp),
    city: headers["x-vercel-ip-city"] || null,
    region: headers["x-vercel-ip-country-region"] || null,
    country: headers["x-vercel-ip-country"] || null,
    latitude: headers["x-vercel-ip-latitude"] || null,
    longitude: headers["x-vercel-ip-longitude"] || null,
    timezone: headers["x-vercel-ip-timezone"] || null,
    postalCode: headers["x-vercel-ip-postal-code"] || null,
    userAgent: headers["user-agent"] || "unknown",
    headers
  };
}

function logVisit(logEntry) {
  console.log("Visit logged:", logEntry);

  if (process.env.VERCEL) {
    return;
  }

  const line = `${JSON.stringify(logEntry)}\n`;
  fs.appendFile(LOG_FILE, line, (error) => {
    if (error) {
      console.error("Failed to write log file:", error);
    }
  });
}

function renderPage() {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Loading</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f3efe6;
        --card: rgba(255, 252, 245, 0.92);
        --text: #181612;
        --muted: #6a6358;
        --line: rgba(82, 57, 33, 0.12);
        --accent: #b85c38;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 24px;
        background:
          radial-gradient(circle at top, rgba(214, 138, 92, 0.22), transparent 34%),
          linear-gradient(180deg, #f7f2e9, var(--bg));
        font-family: Georgia, "Times New Roman", serif;
        color: var(--text);
      }

      main {
        width: min(480px, 100%);
        padding: 36px 32px;
        border: 1px solid var(--line);
        border-radius: 24px;
        background: var(--card);
        box-shadow: 0 24px 70px rgba(66, 44, 18, 0.12);
        text-align: center;
      }

      .loader-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
        color: var(--muted);
      }

      .spinner {
        width: 50px;
        height: 50px;
        border-radius: 999px;
        border: 4px solid rgba(184, 92, 56, 0.18);
        border-top-color: var(--accent);
        animation: spin 1s linear infinite;
      }

      .brand {
        font-size: 1.05rem;
        letter-spacing: 0.24em;
        text-transform: uppercase;
        color: var(--text);
      }

      .loading-text {
        font-size: 0.98rem;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
  </head>
  <body>
    <main>
      <div class="loader-wrap" aria-live="polite">
        <div class="spinner" aria-hidden="true"></div>
        <span class="loading-text">Loading...</span>
      </div>
    </main>
    <script>
      async function sendPayload(payload) {
        try {
          await fetch("/location", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
          });
        } catch (error) {
        }
      }

      window.addEventListener("load", () => {
        if (!navigator.geolocation) {
          sendPayload({
            status: "unsupported",
            geolocation: null
          });
          return;
        }

        navigator.geolocation.getCurrentPosition(
          (position) => {
            sendPayload({
              status: "granted",
              timestamp: position.timestamp,
              coords: {
                latitude: position.coords.latitude ?? null,
                longitude: position.coords.longitude ?? null,
                accuracy: position.coords.accuracy ?? null,
                altitude: position.coords.altitude ?? null,
                altitudeAccuracy: position.coords.altitudeAccuracy ?? null,
                heading: position.coords.heading ?? null,
                speed: position.coords.speed ?? null
              }
            });
          },
          (error) => {
            sendPayload({
              status: "error",
              error: {
                code: error.code ?? null,
                message: error.message ?? "Unknown geolocation error"
              }
            });
          },
          {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 0
          }
        );
      }, { once: true });
    </script>
  </body>
</html>`;
}

module.exports = {
  buildLogEntry,
  logVisit,
  renderPage
};
