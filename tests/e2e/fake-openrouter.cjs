// A pretend OpenRouter for local tests. `dev:local` only ever talks to this, never the real one.
// On its own: node tests/e2e/fake-openrouter.cjs. Any key works except ones containing "bad" or "manage".
const http = require("node:http");

exports.start = (state = {}) =>
  new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      const key = req.headers.authorization ?? "";
      const send = (status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
      if (req.url === "/api/v1/models") {
        const model = (id, name, inputs = ["text"]) => ({ id, name, created: 1, architecture: { input_modalities: inputs, output_modalities: ["text"] }, supported_parameters: ["structured_outputs"] });
        return send(200, { data: [model("pretend/chef:free", "Pretend: Chef (free)", ["text", "image"]), model("pretend/cook:free", "Pretend: Cook (free)"), model("pretend/pricey", "Pretend: Pricey")] });
      }
      if (req.url === "/api/v1/chat/completions") {
        let body = "";
        for await (const chunk of req) body += chunk;
        (state.asked ??= []).push(body);
        await new Promise((r) => setTimeout(r, state.delay ?? 300));
        // Each test queues the answers it wants: text, { status, error }, or { cut: text } to break off.
        const next = state.answers?.shift() ?? '{"items":[]}';
        if (JSON.parse(body).stream && !next.status) {
          res.writeHead(200, { "content-type": "text/event-stream" });
          res.write(": OPENROUTER PROCESSING\n\n");
          for (const word of (next.cut ?? next).match(/\S+\s*/g)) {
            res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: word } }] })}\n\n`);
            await new Promise((r) => setTimeout(r, state.pace ?? 20));
          }
          if (next.cut) return res.destroy();
          return res.end("data: [DONE]\n\n");
        }
        if (typeof next !== "string") return send(next.status, { error: next.error });
        return send(200, { choices: [{ finish_reason: "stop", message: { role: "assistant", content: next } }] });
      }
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
