// A pretend OpenRouter for local tests. `dev:local` only ever talks to this, never the real one.
// On its own: node tests/e2e/fake-openrouter.cjs. Any key works except ones containing "bad" or "manage".
const http = require("node:http");

exports.start = (state = {}) =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const key = req.headers.authorization ?? "";
      const send = (status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
      if (req.url !== "/api/v1/key") return send(404, { error: { message: "Not found" } });
      if (state.down) return send(500, {});
      if (key.includes("bad")) return send(401, { error: { code: 401, message: "User not found." } });
      send(200, {
        data: {
          label: "pretend",
          is_management_key: key.includes("manage"),
          free_model_daily_requests: { limit: 50, remaining: state.left ?? 47, used: 3 },
          data_policy: { free_model_training_disabled: !!state.trainingOff, paid_model_training_disabled: true },
        },
      });
    });
    server.listen(8787, "127.0.0.1", () => resolve(server));
  });
if (require.main === module) exports.start().then(() => console.log("Pretend OpenRouter on port 8787"));
