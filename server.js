const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = __dirname;
const MAX_ORDER_PAISE = 500000;
const createdOrders = new Map();
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

loadEnvFile();
const PORT = Number(process.env.PORT || 4173);

function loadEnvFile() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  const contents = fs.readFileSync(envPath, "utf8");
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || match[1].startsWith("#") || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}

function providerConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  if (!keyId && !keySecret) return { mode: "simulation", keyId: "", keySecret: "" };
  if (keyId.startsWith("rzp_test_") && keySecret) {
    return { mode: "razorpay_test", keyId, keySecret };
  }
  return { mode: "disabled", keyId: "", keySecret: "" };
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(JSON.stringify(body));
}

function isAllowedBrowserOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    const requestHost = new URL(`http://${req.headers.host || "localhost"}`).hostname.toLowerCase();
    return parsed.protocol === "http:"
      && parsed.port === String(PORT)
      && ["127.0.0.1", "localhost"].includes(parsed.hostname.toLowerCase())
      && parsed.hostname.toLowerCase() === requestHost;
  } catch {
    return false;
  }
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 12000) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(JSON.parse(raw || "{}")); }
      catch { reject(new Error("Request body must be valid JSON")); }
    });
    req.on("error", reject);
  });
}

async function createRazorpayOrder(config, amount, receipt) {
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.keyId}:${config.keySecret}`).toString("base64")}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ amount, currency: "INR", receipt, notes: { merchant: "Mitti & Co.", source: "Mitra demo" } }),
    signal: AbortSignal.timeout(12000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = result?.error?.description || "Razorpay did not create the test order.";
    throw new Error(message);
  }
  return result;
}

async function handleApi(req, res, url) {
  if (req.method === "POST" && !isAllowedBrowserOrigin(req)) {
    return sendJson(res, 403, { error: "Cross-origin requests are not allowed." });
  }
  const config = providerConfig();
  if (req.method === "GET" && url.pathname === "/api/health") {
    return sendJson(res, 200, {
      mode: config.mode,
      keyId: config.mode === "razorpay_test" ? config.keyId : "",
      message: config.mode === "simulation"
        ? "Local simulation. No payment provider is connected."
        : config.mode === "razorpay_test"
          ? "Razorpay test credentials are configured. No live credentials are accepted."
          : "Credentials are incomplete or are not test keys. Configure both Razorpay test keys to enable checkout."
    });
  }

  if (req.method === "POST" && url.pathname === "/api/orders") {
    let body;
    try { body = await readJson(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    const amount = Number(body.amount);
    if (!Number.isInteger(amount) || amount < 100 || amount > MAX_ORDER_PAISE) {
      return sendJson(res, 400, { error: "Order amount must be between ₹1 and ₹5,000." });
    }
    if (config.mode === "disabled") return sendJson(res, 503, { error: "Razorpay test credentials are incomplete or invalid." });

    const receipt = `mitra_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
    if (body.simulateFailure === true) {
      return sendJson(res, 200, {
        mode: "simulation",
        status: "failed",
        failure: "gateway_timeout",
        amount,
        receipt,
        message: "Simulated gateway timeout. No order or charge was created."
      });
    }

    try {
      if (config.mode === "razorpay_test") {
        const order = await createRazorpayOrder(config, amount, receipt);
        createdOrders.set(order.id, { amount: order.amount, currency: order.currency, createdAt: Date.now() });
        return sendJson(res, 201, {
          mode: "razorpay_test",
          status: order.status,
          id: order.id,
          amount: order.amount,
          currency: order.currency,
          receipt
        });
      }

      const id = `sim_order_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
      createdOrders.set(id, { amount, currency: "INR", createdAt: Date.now() });
      return sendJson(res, 201, { mode: "simulation", status: "created", id, amount, currency: "INR", receipt });
    } catch (error) {
      return sendJson(res, 502, {
        error: error.name === "TimeoutError"
          ? "Razorpay test mode timed out. Order status is unknown; check the test dashboard before retrying to avoid a duplicate."
          : error.message || "Razorpay test mode could not confirm order creation. Check its status before retrying."
      });
    }
  }

  if (req.method === "POST" && url.pathname === "/api/payments/verify") {
    let body;
    try { body = await readJson(req); }
    catch (error) { return sendJson(res, 400, { error: error.message }); }
    if (config.mode !== "razorpay_test") return sendJson(res, 409, { error: "Payment verification is available only for a Razorpay test order." });
    const order = createdOrders.get(body.razorpay_order_id);
    if (!order || typeof body.razorpay_payment_id !== "string" || typeof body.razorpay_signature !== "string") {
      return sendJson(res, 400, { error: "Payment response is incomplete or the order was not created in this session." });
    }
    const expected = crypto.createHmac("sha256", config.keySecret)
      .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
      .digest("hex");
    const received = Buffer.from(body.razorpay_signature, "hex");
    const expectedBuffer = Buffer.from(expected, "hex");
    if (received.length !== expectedBuffer.length || !crypto.timingSafeEqual(received, expectedBuffer)) {
      return sendJson(res, 400, { error: "The payment signature could not be verified. No success was recorded." });
    }
    return sendJson(res, 200, {
      verified: true,
      orderId: body.razorpay_order_id,
      paymentId: body.razorpay_payment_id,
      amount: order.amount,
      currency: order.currency,
      message: "Test payment signature verified. Settlement status is not checked here."
    });
  }
  return sendJson(res, 404, { error: "API route not found." });
}

function serveFile(req, res, url) {
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";
  const filePath = path.resolve(ROOT, `.${pathname}`);
  if (!filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not found");
    }
    res.writeHead(200, {
      "Content-Type": contentTypes[path.extname(filePath)] || "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'self'; script-src 'self' https://*.razorpay.com; style-src 'self' 'unsafe-inline' https://*.razorpay.com; connect-src 'self' https://api.razorpay.com https://*.razorpay.com; frame-src https://api.razorpay.com https://*.razorpay.com; img-src 'self' data: https://*.razorpay.com; base-uri 'none'; frame-ancestors 'none'"
    });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname.startsWith("/api/")) {
    handleApi(req, res, url).catch(() => sendJson(res, 500, { error: "Unexpected server error." }));
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    return res.end("Method not allowed");
  }
  serveFile(req, res, url);
});

server.listen(PORT, "127.0.0.1", () => {
  const mode = providerConfig().mode;
  console.log(`Mitra workbench (${mode}) is running at http://127.0.0.1:${PORT}`);
});
