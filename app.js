const state = {
  track: "growth",
  provider: { mode: "static_simulation", keyId: "", message: "Checking local setup…" },
  cart: { runner: true, coasters: false },
  createdOrder: null,
  failureKind: "",
  recoveryRun: false,
  recoveryNotice: false,
  audit: [],
  pendingApproval: null
};

const productCatalog = [
  { sku: "MIT-RUN-IND-01", title: "Indigo Jute Runner", price: 1299, stock: 24, ships: "2–3 days", material: "handwoven jute", color: "indigo", keywords: ["runner", "table", "jute", "indigo", "dining"] },
  { sku: "MIT-COA-CLAY-02", title: "Clay coaster pair", price: 399, stock: 18, ships: "", keywords: ["coaster", "clay", "table", "drink"] },
  { sku: "MIT-NAP-BLK-01", title: "Block-print napkins", price: 649, stock: 12, ships: "", keywords: ["napkin", "block print", "cloth", "table"] },
  { sku: "MIT-LGT-BRS-03", title: "Brass tea-light set", price: 899, stock: 7, ships: "", keywords: ["brass", "light", "candle", "gift", "tea-light"] }
];

const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0
}).format(value);
const exactMoney = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2
}).format(value);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const page = document.querySelector("#page-content");
const dialog = document.querySelector("#action-dialog");

const recoveryCases = [
  { id: "RC-1001", type: "Failed payment", amount: 1299, channel: "WhatsApp", attempts: 1, outcome: "Recovered" },
  { id: "RC-1002", type: "Checkout abandoned", amount: 2599, channel: "Email", attempts: 1, outcome: "Recovered" },
  { id: "RC-1003", type: "Overdue invoice", amount: 1800, channel: "Email", attempts: 2, outcome: "Recovered" },
  { id: "RC-1004", type: "Failed payment", amount: 3200, channel: "WhatsApp", attempts: 2, outcome: "Recovered" },
  { id: "RC-1005", type: "Checkout abandoned", amount: 1499, channel: "Email", attempts: 1, outcome: "Recovered" },
  { id: "RC-1006", type: "Overdue invoice", amount: 2999, channel: "Email", attempts: 2, outcome: "Recovered" },
  { id: "RC-1007", type: "Failed payment", amount: 1999, channel: "WhatsApp", attempts: 1, outcome: "Recovered" },
  { id: "RC-1008", type: "Checkout abandoned", amount: 2399, channel: "Email", attempts: 1, outcome: "Recovered" },
  { id: "RC-1009", type: "Overdue invoice", amount: 3499, channel: "Email", attempts: 2, outcome: "Recovered" },
  { id: "RC-1010", type: "Failed payment", amount: 1799, channel: "WhatsApp", attempts: 1, outcome: "Recovered" },
  { id: "RC-1011", type: "Checkout abandoned", amount: 2899, channel: "Email", attempts: 2, outcome: "Recovered" },
  { id: "RC-1012", type: "Failed payment", amount: 2199, channel: "WhatsApp", attempts: 1, outcome: "Recovered" },
  { id: "RC-1013", type: "Overdue invoice", amount: 1600, channel: "Email", attempts: 2, outcome: "Recovered" },
  { id: "RC-1014", type: "Checkout abandoned", amount: 3199, channel: "Email", attempts: 1, outcome: "Recovered" },
  { id: "RC-1015", type: "Failed payment", amount: 1499, channel: "WhatsApp", attempts: 2, outcome: "Recovered" },
  { id: "RC-1016", type: "Overdue invoice", amount: 2999, channel: "Email", attempts: 1, outcome: "Recovered" },
  { id: "RC-1017", type: "Checkout abandoned", amount: 1253, channel: "Email", attempts: 2, outcome: "Recovered" },
  { id: "RC-1018", type: "Failed payment", amount: 2190, channel: "WhatsApp", attempts: 0, outcome: "No response" },
  { id: "RC-1019", type: "Checkout abandoned", amount: 1680, channel: "Email", attempts: 2, outcome: "No response" },
  { id: "RC-1020", type: "Overdue invoice", amount: 4280, channel: "Email", attempts: 1, outcome: "No response" },
  { id: "RC-1021", type: "Failed payment", amount: 1150, channel: "WhatsApp", attempts: 2, outcome: "Opted out" },
  { id: "RC-1022", type: "Checkout abandoned", amount: 2075, channel: "Email", attempts: 1, outcome: "No response" },
  { id: "RC-1023", type: "Overdue invoice", amount: 3520, channel: "Email", attempts: 2, outcome: "No response" },
  { id: "RC-1024", type: "Failed payment", amount: 1790, channel: "WhatsApp", attempts: 1, outcome: "No response" }
].map((item, index) => ({
  ...item,
  paidWithinDays: item.outcome === "Recovered" ? 1 + (index % 7) : null
}));
const recoveredCases = recoveryCases.filter((item) => item.outcome === "Recovered" && item.paidWithinDays <= 7);
const recoveredAmount = recoveredCases
  .reduce((total, item) => total + item.amount, 0);
const recoveredCount = recoveredCases.length;

const reconRecords = Array.from({ length: 57 }, (_, index) => {
  const number = String(index + 1).padStart(3, "0");
  const amount = 1800 + ((index * 725) % 11600);
  return {
    payout: `POT-${number}`,
    bankRef: `BNK-${String(7801 + index).padStart(4, "0")}`,
    ledger: `SET-${number}`,
    amount,
    day: String(1 + (index % 6)).padStart(2, "0"),
    status: "Matched",
    reason: ""
  };
});
reconRecords.push(
  { payout: "POT-058", bankRef: "BNK-7858", ledger: "SET-058", amount: 3740, bankAmount: 3700, day: "05", status: "Exception", reason: "Net amount differs by ₹40" },
  { payout: "POT-059", bankRef: "BNK-7859", ledger: "—", amount: 5160, day: "06", status: "Exception", reason: "Ledger row missing" },
  { payout: "—", bankRef: "—", ledger: "INV-403", amount: 2890, day: "—", status: "Exception", reason: "Duplicate ledger row" }
);

const riskThreshold = 0.70;
const riskSeed = [
  { id: "TXN-94821", actual: "Fraud", amount: 8900, attempts: 5, newDevice: true, addressMismatch: true, rapidRetries: true, reason: "New device · address mismatch · rapid retries" },
  { id: "TXN-94867", actual: "Fraud", amount: 4200, attempts: 4, newDevice: false, addressMismatch: true, rapidRetries: true, reason: "Address mismatch · repeated payment attempts" },
  { id: "TXN-94903", actual: "Fraud", amount: 3600, attempts: 4, newDevice: true, addressMismatch: false, rapidRetries: true, reason: "New device · 4 attempts in 2 min" },
  { id: "TXN-94911", actual: "Fraud", amount: 2780, attempts: 4, newDevice: true, addressMismatch: true, rapidRetries: false, reason: "Address mismatch · new device" },
  { id: "TXN-94914", actual: "Fraud", amount: 5100, attempts: 5, newDevice: false, addressMismatch: true, rapidRetries: true, reason: "High retry count · address mismatch" },
  { id: "TXN-94918", actual: "Fraud", amount: 6400, attempts: 4, newDevice: true, addressMismatch: false, rapidRetries: true, reason: "New device · rapid retries" },
  { id: "TXN-94924", actual: "Fraud", amount: 1880, attempts: 4, newDevice: false, addressMismatch: true, rapidRetries: true, reason: "Repeated attempts · address mismatch" },
  { id: "TXN-94929", actual: "Fraud", amount: 7300, attempts: 5, newDevice: true, addressMismatch: false, rapidRetries: true, reason: "New device · high retry count" },
  { id: "TXN-94932", actual: "Fraud", amount: 2920, attempts: 4, newDevice: true, addressMismatch: true, rapidRetries: false, reason: "New device · address mismatch" },
  { id: "TXN-94935", actual: "Fraud", amount: 1510, attempts: 2, newDevice: false, addressMismatch: true, rapidRetries: false, reason: "Address mismatch only · below threshold" },
  { id: "TXN-94937", actual: "Fraud", amount: 2480, attempts: 2, newDevice: true, addressMismatch: false, rapidRetries: false, reason: "New device only · below threshold" },
  { id: "TXN-94941", actual: "Legitimate", amount: 1240, attempts: 4, newDevice: true, addressMismatch: false, rapidRetries: true, reason: "New device · 4 retries in 2 min" },
  { id: "TXN-94946", actual: "Legitimate", amount: 1180, attempts: 4, newDevice: false, addressMismatch: true, rapidRetries: true, reason: "Repeated attempts · address mismatch" },
  { id: "TXN-94948", actual: "Legitimate", amount: 1390, attempts: 4, newDevice: true, addressMismatch: true, rapidRetries: false, reason: "New device · address mismatch" }
];
const riskCases = [
  ...riskSeed,
  ...Array.from({ length: 34 }, (_, index) => ({
    id: `TXN-${String(94960 + index)}`,
    actual: "Legitimate",
    amount: 700 + ((index * 317) % 4300),
    attempts: 1 + (index % 2),
    newDevice: false,
    addressMismatch: false,
    rapidRetries: false,
    reason: "No high-risk signals"
  }))
].map((record) => ({
  ...record,
  score: Math.min(0.99, 0.05
    + (record.attempts >= 4 ? 0.27 : 0)
    + (record.newDevice ? 0.18 : 0)
    + (record.addressMismatch ? 0.22 : 0)
    + (record.rapidRetries ? 0.22 : 0))
}));
const riskMetrics = riskCases.reduce((metrics, record) => {
  const predictedRisk = record.score >= riskThreshold;
  if (predictedRisk && record.actual === "Fraud") metrics.tp += 1;
  else if (predictedRisk) { metrics.fp += 1; metrics.fpExposure += record.amount; }
  else if (record.actual === "Fraud") metrics.fn += 1;
  else metrics.tn += 1;
  return metrics;
}, { tp: 0, fp: 0, fn: 0, tn: 0, fpExposure: 0 });
const riskPrecision = (riskMetrics.tp / (riskMetrics.tp + riskMetrics.fp) * 100).toFixed(1);
const riskRecall = (riskMetrics.tp / (riskMetrics.tp + riskMetrics.fn) * 100).toFixed(1);
const riskAccuracy = ((riskMetrics.tp + riskMetrics.tn) / riskCases.length * 100).toFixed(1);
const riskFlagged = riskCases.filter((record) => record.score >= riskThreshold);

const trackTitles = {
  growth: { track: "Track 01 · AI Growth & Agentic Commerce", title: "Make every visit worth more.", subtitle: "A buyer agent can read the catalog, explain a relevant add-on and prepare a capped Razorpay test order. The merchant approves every money step." },
  risk: { track: "Track 02 · AI Risk Manager", title: "Catch suspicious activity. Keep judgment human.", subtitle: "A held-out synthetic batch shows what the detector catches, what it misses and what a false positive costs before anything reaches a customer." },
  recovery: { track: "Track 03 · AI Revenue Recovery", title: "Find the payments that can still come back.", subtitle: "Replay a bounded recovery workflow over labeled synthetic outcomes, with contact limits, stop rules and a traceable recovery total." },
  finance: { track: "Track 04 · AI Finance Controller", title: "Close the settlement loop with evidence.", subtitle: "Match a 60-row synthetic batch across gateway, bank and ledger records. Uncertain rows stay on the exception list." }
};

function heading(track, title, subtitle, actions = "") {
  return `<div class="page-heading">
    <div><span class="eyebrow">${track}</span><h1>${title}</h1><p class="page-subtitle">${subtitle}</p></div>
    ${actions ? `<div class="heading-actions">${actions}</div>` : ""}
  </div>`;
}

function renderGrowth() {
  const subtotal = (state.cart.runner ? 1299 : 0) + (state.cart.coasters ? 399 : 0);
  const catalogRows = productCatalog.map((item) => `<div class="catalog-row"><strong>${item.title}</strong><span>${money(item.price)}</span><span class="stock-ok">${item.stock} in stock</span></div>`).join("");
  const providerNote = state.provider.mode === "razorpay_test"
    ? "Test keys connected. Creating an order is separate from verifying a test payment."
    : state.provider.mode === "disabled"
      ? "Order actions are disabled because credentials are incomplete or not test keys. Clear them for local simulation, or configure both test keys."
      : state.provider.mode === "static_simulation"
        ? "Hosted static preview. Orders and timeout handling are simulated in this browser; no API is called."
      : "Local simulation is active. It creates no Razorpay order and moves no money.";
  const orderRecord = state.createdOrder ? `<div class="order-record ${state.createdOrder.status === "failed" ? "order-failed" : ""}">
      <span class="order-record-mark">${state.createdOrder.status === "failed" ? "!" : "✓"}</span>
      <div><strong>${state.createdOrder.status === "failed" ? "Timeout preview · no order created" : "Order ready"}</strong>
        <small>${escapeHtml(state.createdOrder.id || "No order ID")} · ${state.createdOrder.mode === "razorpay_test" ? "Razorpay test mode" : state.createdOrder.mode === "static_simulation" ? "GitHub Pages simulation" : "local simulation"}</small>
        ${state.createdOrder.status === "failed" ? `<small class="fallback-copy">No charge or order was created. Keep this cart and try a different payment route when the gateway is available.</small>` : ""}
      </div>
      ${state.createdOrder.status !== "failed" && state.createdOrder.mode === "razorpay_test" ? `<button class="button button-secondary" id="open-checkout">Open test checkout</button>` : ""}
    </div>` : "";
  return `${heading("Track 01 · AI Growth & Agentic Commerce", "Make every visit worth more.", "A catalog-bound buyer agent answers from listed products, explains one optional add-on and prepares a capped Razorpay test order. The merchant approves every money step.", `<button class="button button-quiet" id="catalog-focus"><svg viewBox="0 0 18 18"><path d="M3 3.5h12v11H3zM6 6.5h6M6 9h6M6 11.5h3"/></svg>Catalog record</button><button class="button button-primary" id="create-order"><svg viewBox="0 0 18 18"><path d="M3.5 5.5h11l-1 9h-9l-1-9ZM6.5 5.5v-1a2.5 2.5 0 0 1 5 0v1"/></svg>Create test order · ${money(subtotal)}</button>`)}
    <div class="commerce-grid">
      <section class="panel buyer-panel" aria-labelledby="buyer-panel-title">
        <div class="buyer-head"><span class="buyer-orb" aria-hidden="true">✳</span><span class="buyer-head-text"><strong id="buyer-panel-title">Buyer conversation</strong><small>Catalog agent · deterministic lookup</small></span><span class="mini-tag good"><span class="tiny-dot"></span>Catalog readable</span></div>
        <div class="conversation">
          <div class="message message-buyer"><p>I'm setting up a small dining table. What would go well with the handwoven runner?</p></div>
          <div class="message message-agent"><span class="message-meta">NILA · MITTI BUYER AGENT</span><p>The <strong>Indigo Jute Runner</strong> is a good fit. It is handwoven, in stock and ships in 2–3 days. I can add a matching pair of clay coasters for <strong>₹399</strong> if you want them.</p></div>
          <div class="recommendation">
            <span class="product-art" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M8 10h24l-3 21H11L8 10Z"/><path d="M11 15h18M12 20h16M13 25h14M15 10l2 21M22 10l2 21"/></svg></span>
            <div class="recommendation-copy"><strong>Pair of clay coasters</strong><p>Complements the runner · 18 pairs in stock</p></div>
            <span class="product-price">₹399</span>
          </div>
          <div class="agent-reason"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="M8 7.2v3.4M8 4.8h.01"/></svg><span>Why this suggestion: the buyer asked for a coordinated table setting. One optional add-on; no discount, no automatic purchase.</span></div>
        </div>
        <div class="chat-input-wrap"><form id="buyer-question-form"><label class="sr-only" for="buyer-question">Ask about the catalog</label><input id="buyer-question" name="question" maxlength="120" autocomplete="off" placeholder="Ask about price, stock or a product"><button class="button button-primary" type="submit">Ask catalog</button></form><small>Answers use these four catalog records only. No model-generated product facts.</small></div>
        <div class="chat-footer"><span class="guardrail-inline">${providerNote} Cart cap: ₹5,000 · approval required before an order is created.</span><div class="cart-total"><small>Current cart</small><strong>${money(subtotal)}</strong></div></div>
      </section>

      <div class="commerce-side">
        <section class="panel cart-panel" aria-labelledby="cart-title">
          <div class="panel-head"><div><h2 id="cart-title">Order preview</h2><p>Nothing is charged at this stage.</p></div><span class="mini-tag">${state.cart.coasters ? "2 items" : "1 item"}</span></div>
          <div class="cart-line"><span class="line-thumb" aria-hidden="true">▤</span><span>Indigo Jute Runner</span><strong>₹1,299</strong></div>
          ${state.cart.coasters ? `<div class="cart-line added"><span class="line-thumb" aria-hidden="true">◌</span><span>Clay coaster pair</span><strong>₹399</strong></div>` : `<div class="cart-line"><span class="line-thumb" aria-hidden="true">＋</span><button class="text-button" id="add-upsell">Add the optional coasters · ₹399</button></div>`}
          <div class="cart-totals"><div><span>Subtotal</span><strong>${money(subtotal)}</strong></div><div><span>Shipping</span><span>Calculated after address</span></div></div>
          <div class="cart-actions"><button class="button button-primary" id="create-order-small">Create test order</button><button class="button button-danger" id="simulate-failure">Preview a timeout</button></div>
          ${orderRecord}
        </section>

        <section class="panel catalog-panel" id="catalog-panel" aria-labelledby="catalog-title">
          <div class="panel-head"><div><h2 id="catalog-title">Agent-readable catalog</h2><p>Availability and prices from the demo catalog</p></div><span class="mini-tag good">4 listed</span></div>
          <div class="catalog-list">${catalogRows}</div>
          <div class="catalog-foot"><span>Structured product data · v1</span><button class="text-button" id="toggle-catalog">View JSON</button></div>
          <pre class="catalog-json" id="catalog-json" hidden>{
  "sku": "MIT-RUN-IND-01",
  "title": "Indigo Jute Runner",
  "price_inr": 1299,
  "stock_quantity": 24,
  "availability": "in_stock",
  "material": "handwoven jute",
  "color": "indigo",
  "ships_in_days": [2, 3],
  "optional_add_on": "MIT-COA-CLAY-02"
}</pre>
        </section>
      </div>
    </div>
    ${state.recoveryNotice ? `<div class="failure-banner"><span>!</span><div><strong>${state.failureKind === "unknown" ? "Order status needs review" : "Gateway timeout handled"}</strong><p>${state.failureKind === "unknown" ? "Razorpay did not confirm whether an order was created. Keep the cart, check the test dashboard, and do not retry until its status is clear." : "The timeout was injected before any Razorpay call. No order or charge was created, and the cart is unchanged."}</p></div><button class="icon-button" id="dismiss-failure" aria-label="Dismiss message">×</button></div>` : ""}
    <div class="track-note"><strong>Money boundary:</strong> catalog answers are deterministic, recommendation is optional, order cap is ₹5,000, and checkout needs a second explicit click. The server rejects non-test credentials. This demo never uses a live key.</div>`;
}

function renderRisk() {
  const sample = [
    ...riskCases.filter((record) => record.actual === "Fraud" && record.score >= riskThreshold).slice(0, 3),
    riskCases.find((record) => record.actual === "Legitimate" && record.score >= riskThreshold)
  ];
  return `${heading("Track 02 · AI Risk Manager", "Catch suspicious activity. Keep judgment human.", "A held-out synthetic batch shows what the detector catches, what it misses and what a false positive costs before anything reaches a customer.", `<button class="button button-quiet" id="risk-method">How scoring works</button><button class="button button-primary" id="queue-review">Queue ${riskFlagged.length} for review</button>`)}
    <div class="metric-row">
      <div class="metric"><div class="metric-label"><span>Held-out records</span><span class="mini-tag">Unseen labels</span></div><div class="metric-value">${riskCases.length}</div><div class="metric-foot">Synthetic transactions · fixed seed</div></div>
      <div class="metric"><div class="metric-label"><span>Precision</span><span class="mini-tag good">${riskMetrics.tp} / ${riskMetrics.tp + riskMetrics.fp} flagged</span></div><div class="metric-value">${riskPrecision}%</div><div class="metric-foot">${riskMetrics.tp} true positives · ${riskMetrics.fp} false positives</div></div>
      <div class="metric"><div class="metric-label"><span>Recall</span><span class="mini-tag warn">${riskMetrics.tp} / ${riskMetrics.tp + riskMetrics.fn} fraud</span></div><div class="metric-value">${riskRecall}%</div><div class="metric-foot">${riskMetrics.fn} fraud cases missed in this batch</div></div>
      <div class="metric"><div class="metric-label"><span>Accuracy</span><span class="mini-tag">${riskMetrics.tp + riskMetrics.tn} / ${riskCases.length}</span></div><div class="metric-value">${riskAccuracy}%</div><div class="metric-foot">Threshold fixed at score ≥ ${riskThreshold.toFixed(2)}</div></div>
    </div>
    <div class="risk-grid">
      <section class="panel matrix-panel" aria-labelledby="matrix-title">
        <div class="panel-head"><div><h2 id="matrix-title">Held-out confusion matrix</h2><p>Positive class: confirmed fraud · total ${riskCases.length} records</p></div><span class="mini-tag">Threshold ${riskThreshold.toFixed(2)}</span></div>
        <p class="matrix-legend">Rows are actual labels. Columns are detector predictions.</p>
        <div class="matrix-grid" role="img" aria-label="Confusion matrix: ${riskMetrics.tp} true positives, ${riskMetrics.fp} false positives, ${riskMetrics.fn} false negatives, ${riskMetrics.tn} true negatives">
          <span></span><span class="matrix-axis">Predicted fraud</span><span class="matrix-axis">Predicted clear</span>
          <span class="matrix-axis vertical">Actual fraud</span><div class="matrix-cell tp"><strong>${riskMetrics.tp}</strong><span>True positive</span></div><div class="matrix-cell fn"><strong>${riskMetrics.fn}</strong><span>False negative</span></div>
          <span class="matrix-axis vertical">Actual clear</span><div class="matrix-cell fp"><strong>${riskMetrics.fp}</strong><span>False positive</span></div><div class="matrix-cell tn"><strong>${riskMetrics.tn}</strong><span>True negative</span></div>
        </div>
        <div class="matrix-foot"><span><strong>Decision:</strong> send flagged rows to review only.</span><span class="review-cost"><strong>FP exposure:</strong> ${money(riskMetrics.fpExposure)} delayed GMV</span></div>
      </section>
      <section class="panel risk-list" aria-labelledby="risk-list-title">
        <div class="panel-head"><div><h2 id="risk-list-title">Flagged transaction sample</h2><p>Four of ${riskFlagged.length} flagged examples, including a false positive</p></div><span class="mini-tag warn">Review only</span></div>
        <div class="table-scroll"><table class="data-table">
          <thead><tr><th>Transaction</th><th>Amount</th><th>Score</th><th>Held-out label</th></tr></thead>
          <tbody>${sample.map((record) => `<tr><td><strong>${record.id}</strong><small>${record.reason}</small></td><td class="amount">${money(record.amount)}</td><td class="score">${record.score.toFixed(2)}</td><td><span class="mini-tag ${record.actual === "Fraud" ? "danger" : "warn"}">${record.actual === "Fraud" ? "Fraud" : "Legitimate · FP"}</span></td></tr>`).join("")}</tbody>
        </table></div>
        <div class="risk-foot"><p>All ${riskFlagged.length} flagged records enter a human review queue.</p><span class="mini-tag">No auto-decline</span></div>
      </section>
    </div>
    <div class="cost-note"><span aria-hidden="true">ⓘ</span><span><b>False-positive cost:</b> ${money(riskMetrics.fpExposure)} is the gross merchandise value delayed by ${riskMetrics.fp} legitimate holds. It is not a permanent loss estimate. No transaction is blocked automatically.</span></div>`;
}

function recoveryStatus(item) {
  if (item.outcome === "Recovered") return `<span class="mini-tag good">Paid · day ${item.paidWithinDays}</span>`;
  if (item.outcome === "Opted out") return `<span class="mini-tag warn">Opted out</span>`;
  return `<span class="mini-tag">No response</span>`;
}

function renderRecovery() {
  const paid = `${recoveredCount} / ${recoveryCases.length}`;
  const eligibleRate = `${(recoveredCount / recoveryCases.length * 100).toFixed(1)}%`;
  const shownCases = recoveryCases.slice(0, 6);
  return `${heading("Track 03 · AI Revenue Recovery", "Find the payments that can still come back.", "Replay a bounded recovery workflow over labeled synthetic outcomes, with contact limits, stop rules and a traceable recovery total.", `<button class="button button-quiet" id="recovery-rules">Review stop rules</button><button class="button button-primary" id="run-recovery">${state.recoveryRun ? "Replay batch" : "Run recovery preview"}</button>`)}
    <div class="metric-row">
      <div class="metric"><div class="metric-label"><span>At-risk batch</span><span class="mini-tag">Synthetic</span></div><div class="metric-value">100</div><div class="metric-foot">40 failed · 35 abandoned · 25 overdue</div></div>
      <div class="metric"><div class="metric-label"><span>Contact eligible</span><span class="mini-tag">Consent checked</span></div><div class="metric-value">24</div><div class="metric-foot">76 held out by stop rules</div></div>
      <div class="metric"><div class="metric-label"><span>Recovered in labeled outcomes</span><span class="mini-tag good">${paid}</span></div><div class="metric-value">${money(recoveredAmount)}</div><div class="metric-foot">${eligibleRate} of eligible cases paid within 7 days</div></div>
      <div class="metric"><div class="metric-label"><span>Contact ceiling</span><span class="mini-tag">Per case</span></div><div class="metric-value">2</div><div class="metric-foot">One reminder + one follow-up at 48h</div></div>
    </div>
    <div class="recovery-layout">
      <div class="recovery-main">
        <section class="panel flow-panel" aria-labelledby="flow-title">
          <div class="panel-head"><div><h2 id="flow-title">Recovery workflow</h2><p>Each step is evaluated against the same synthetic 100-record batch.</p></div><span class="mini-tag">Preview only</span></div>
          <div class="flow-steps">
            <div class="flow-step is-done"><span class="flow-step-mark">1</span><strong>Detect risk</strong><small>Failed, abandoned and overdue records</small></div>
            <div class="flow-step is-done"><span class="flow-step-mark">2</span><strong>Check eligibility</strong><small>Consent, paid status and disputes</small></div>
            <div class="flow-step ${state.recoveryRun ? "is-done" : ""}"><span class="flow-step-mark">3</span><strong>Choose reminder</strong><small>Email or WhatsApp, one approved template</small></div>
            <div class="flow-step ${state.recoveryRun ? "is-done" : ""}"><span class="flow-step-mark">4</span><strong>Stop or reconcile</strong><small>Stop on paid, opt-out or dispute</small></div>
          </div>
        </section>
        <section class="panel recovery-batch" aria-labelledby="recovery-batch-title">
          <div class="panel-head"><div><h2 id="recovery-batch-title">Eligible case sample</h2><p>24 consented synthetic records · outcomes pre-labeled in the fixture</p></div><span class="mini-tag">Showing 6</span></div>
          <div class="table-scroll"><table class="data-table">
            <thead><tr><th>Case</th><th>Issue</th><th>Amount</th><th>Channel</th><th>Touches</th><th>Outcome</th></tr></thead>
            <tbody>${shownCases.map((item) => `<tr><td><strong>${item.id}</strong></td><td>${item.type}</td><td class="amount">${money(item.amount)}</td><td>${item.channel}</td><td>${item.attempts} / 2</td><td>${recoveryStatus(item)}</td></tr>`).join("")}</tbody>
          </table></div>
          <div class="risk-foot"><p>Batch value recovered: ${money(recoveredAmount)} across ${recoveredCount} paid labels.</p><button class="text-button" id="export-recovery">Export labeled outcomes</button></div>
        </section>
      </div>
      <section class="panel workflow-panel" aria-labelledby="workflow-title">
        <div class="panel-head"><div><h2 id="workflow-title">Bounded action</h2><p>Preview the chosen intervention</p></div><span class="mini-tag good">Approval gated</span></div>
        <div class="workflow-body"><p class="workflow-kicker">Eligibility and stop rules</p>
          <p class="workflow-rule"><span>✓</span><span>Contact only consented records with no paid event, dispute or prior opt-out.</span></p>
          <p class="workflow-rule"><span>1</span><span>Maximum two touches: one reminder, then one follow-up after 48 hours.</span></p>
          <p class="workflow-rule"><span>⏸</span><span>Stop immediately on payment, opt-out, dispute or a delivery failure.</span></p>
        </div>
        <div class="workflow-callout"><strong>Preview mode:</strong> reads the fixture's labeled outcomes. It sends zero messages and does not initiate payment retries.</div>
        ${state.recoveryRun ? `<div class="run-result"><strong>${money(recoveredAmount)} recovered in source labels</strong><span>${recoveredCount} paid · ${recoveryCases.length - recoveredCount} not recovered · 0 messages sent</span></div>` : ""}
        <button class="button button-primary" id="run-recovery-side">${state.recoveryRun ? "Replay this batch" : "Approve preview run"}</button>
        <p class="workflow-status">${state.recoveryRun ? "Last run: deterministic replay · all outcomes trace to the synthetic fixture." : "No external action is taken. Approval records the preview in the audit trail."}</p>
      </section>
    </div>
    ${state.recoveryRun ? `<div class="track-note"><strong>Measured result:</strong> ${recoveredCount} of ${recoveryCases.length} eligible cases were labeled paid within seven days, totaling ${money(recoveredAmount)}. This is an outcome in the supplied synthetic batch, not money caused or moved by this preview.</div>` : `<div class="track-note"><strong>Recovery source:</strong> all batch counts and paid labels are synthetic fixture data. The preview calculates and records the batch result but sends no customer communication.</div>`}`;
}

function renderFinance() {
  const matched = reconRecords.filter((record) => record.status === "Matched").length;
  const exceptions = reconRecords.filter((record) => record.status === "Exception");
  const matchedRows = reconRecords.filter((record) => record.status === "Matched").slice(0, 4);
  const sample = [...matchedRows, ...exceptions];
  return `${heading("Track 04 · AI Finance Controller", "Close the settlement loop with evidence.", "Match a 60-row synthetic batch across gateway, bank and ledger records. Uncertain rows stay on the exception list.", `<button class="button button-quiet" id="finance-method">Matching rules</button><button class="button button-primary" id="export-finance"><svg viewBox="0 0 18 18"><path d="M9 2.5v8M5.5 7.5 9 11l3.5-3.5M3 12.5v2h12v-2"/></svg>Download 60-row report</button>`)}
    <div class="finance-summary"><div class="finance-summary-left"><span class="finance-summary-icon"><svg viewBox="0 0 20 20"><path d="M4 3.5h12v13H4zM7 7h6M7 10h6M7 13h3"/><path d="M2.5 6v12h12"/></svg></span><div><strong>Settlement reconciliation · synthetic batch</strong><p>Gateway settlement report ↔ bank statement ↔ sales ledger · 01–06 Dec 2026</p></div></div><span class="mini-tag good">No unmatched rows were auto-journaled</span></div>
    <div class="metric-row">
      <div class="metric"><div class="metric-label"><span>Records processed</span><span class="mini-tag">One batch</span></div><div class="metric-value">${reconRecords.length}</div><div class="metric-foot">3 sources · 01–06 Dec 2026</div></div>
      <div class="metric"><div class="metric-label"><span>Matched</span><span class="mini-tag good">Exact evidence</span></div><div class="metric-value">${matched}</div><div class="metric-foot">Gateway, bank and ledger aligned</div></div>
      <div class="metric"><div class="metric-label"><span>Match rate</span><span class="mini-tag">${matched} / ${reconRecords.length}</span></div><div class="metric-value">${(matched / reconRecords.length * 100).toFixed(1)}%</div><div class="metric-foot">No fuzzy amount matching</div></div>
      <div class="metric"><div class="metric-label"><span>Unresolved</span><span class="mini-tag warn">Manual review</span></div><div class="metric-value">${exceptions.length}</div><div class="metric-foot">Kept out of the journal</div></div>
    </div>
    <div class="finance-grid">
      <section class="panel recon-panel" aria-labelledby="recon-title">
        <div class="panel-head"><div><h2 id="recon-title">Reconciliation evidence</h2><p>7 of 60 rows shown · full batch available in the CSV report</p></div><span class="mini-tag">${matched} exact matches</span></div>
        <div class="table-scroll"><table class="data-table">
          <thead><tr><th>Gateway payout</th><th>Bank reference</th><th>Ledger row</th><th>Net amount</th><th>Result</th></tr></thead>
          <tbody>${sample.map((record) => `<tr><td><strong>${record.payout}</strong><small>Settlement · Dec ${record.day}</small></td><td>${record.bankRef}</td><td>${record.ledger}</td><td class="amount">${money(record.amount)}</td><td>${record.status === "Matched" ? `<span class="mini-tag good">Matched</span>` : `<span class="mini-tag warn">Exception</span>`}</td></tr>`).join("")}</tbody>
        </table></div>
        <div class="risk-foot"><p>Matched on payout ID + net amount + value date within one day.</p><span class="mini-tag">Deterministic join</span></div>
      </section>
      <section class="panel exception-panel" aria-labelledby="exceptions-title">
        <div class="panel-head"><div><h2 id="exceptions-title">Open exceptions</h2><p>Evidence is incomplete or inconsistent</p></div><span class="exception-count">${exceptions.length}</span></div>
        <div class="exception-item"><span class="exception-marker">≠</span><div class="exception-copy"><strong>POT-058 · net amount mismatch</strong><p>Gateway ₹3,740 · bank ₹3,700 · variance ₹40</p><span class="unresolved">Unresolved · needs statement check</span></div></div>
        <div class="exception-item"><span class="exception-marker">?</span><div class="exception-copy"><strong>POT-059 · ledger row missing</strong><p>Gateway and bank align at ₹5,160; no matching ledger entry.</p><span class="unresolved">Unresolved · needs ledger source</span></div></div>
        <div class="exception-item"><span class="exception-marker">2×</span><div class="exception-copy"><strong>INV-403 · duplicate ledger row</strong><p>Two rows share this invoice key; no payout was guessed.</p><span class="unresolved">Unresolved · needs duplicate review</span></div></div>
      </section>
    </div>
    <p class="finance-footnote">Batch is synthetic and deterministic. The 57 matched rows require a payout ID, an exact net amount and a settlement date within one day. The three exceptions remain unresolved; the demo does not invent a correcting journal entry.</p>`;
}

function render() {
  document.querySelectorAll(".nav-link").forEach((item) => {
    const active = item.dataset.track === state.track;
    item.classList.toggle("is-active", active);
    if (active) item.setAttribute("aria-current", "page"); else item.removeAttribute("aria-current");
  });
  page.innerHTML = state.track === "growth" ? renderGrowth()
    : state.track === "risk" ? renderRisk()
      : state.track === "recovery" ? renderRecovery() : renderFinance();
  if (state.provider.mode === "disabled") {
    page.querySelectorAll("#create-order, #create-order-small, #simulate-failure").forEach((button) => { button.disabled = true; });
  }
  bindPageActions();
}

function formatTime(date = new Date()) {
  return new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(date);
}

function addAudit({ title, detail, kind = "action" }) {
  state.audit.unshift({ title, detail, kind, time: formatTime(), track: state.track });
  document.querySelector("#audit-count").textContent = String(state.audit.length);
  renderAudit();
}

function renderAudit() {
  const list = document.querySelector("#audit-list");
  list.innerHTML = state.audit.length ? state.audit.map((entry) => `<article class="audit-entry ${entry.kind}"><span class="audit-marker">${entry.kind === "failure" ? "!" : entry.kind === "success" ? "✓" : "•"}</span><div class="audit-copy"><strong>${escapeHtml(entry.title)}</strong><p>${escapeHtml(entry.detail)}</p><span class="audit-time">${entry.time} · ${escapeHtml(trackTitles[entry.track].track.split(" · ")[0])}</span></div></article>`).join("") : `<p class="audit-empty">No actions yet. Approved decisions will appear here.</p>`;
}

function toast(title, detail, kind = "success") {
  const item = document.createElement("div");
  item.className = `toast ${kind === "failure" ? "failure" : ""}`;
  item.innerHTML = `<span class="toast-mark">${kind === "failure" ? "!" : "✓"}</span><div><strong></strong><p></p></div>`;
  item.querySelector("strong").textContent = title;
  item.querySelector("p").textContent = detail;
  document.querySelector("#toast-stack").append(item);
  window.setTimeout(() => item.remove(), 5200);
}

function openApproval({ title, description, rows = [], confirmText = "Approve", warning = false, onApprove }) {
  state.pendingApproval = onApprove;
  document.querySelector("#dialog-eyebrow").textContent = warning ? "Failure preview · no external call" : "Approval required";
  document.querySelector("#dialog-title").textContent = title;
  document.querySelector("#dialog-description").textContent = description;
  document.querySelector("#dialog-icon").classList.toggle("is-warn", warning);
  document.querySelector("#dialog-icon").textContent = warning ? "!" : "↗";
  document.querySelector("#dialog-details").innerHTML = rows.map(([label, value]) => `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join("");
  document.querySelector("#dialog-confirm").textContent = confirmText;
  dialog.showModal();
}

async function requestOrder({ simulateFailure = false } = {}) {
  const amount = (state.cart.runner ? 1299 : 0) + (state.cart.coasters ? 399 : 0);
  if (!amount || amount > 5000) {
    toast("Order not created", "The current cart must be between ₹1 and ₹5,000.", "failure");
    return;
  }
  if (state.provider.mode === "static_simulation") {
    if (simulateFailure) {
      state.createdOrder = null;
      state.recoveryNotice = true;
      state.failureKind = "simulated";
      addAudit({ title: "Payment timeout preview", detail: `Browser-only timeout injected before any API call. Cart held at ${money(amount)}; no order or charge was created.`, kind: "failure" });
      dialog.close();
      render();
      toast("Timeout handled safely", "No API call, order or charge occurred. The cart is unchanged.", "failure");
      return;
    }
    const demoId = `pages_order_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    state.createdOrder = { mode: "static_simulation", status: "created", id: demoId, amount: amount * 100, currency: "INR" };
    state.recoveryNotice = false;
    state.failureKind = "";
    addAudit({ title: "Browser-simulated order created", detail: `${demoId} for ${money(amount)}. Hosted preview only; no API call or money movement occurred.`, kind: "success" });
    dialog.close();
    render();
    toast("Demo order prepared", "This GitHub Pages preview does not call a payment API or move money.");
    return;
  }
  const button = document.querySelector("#dialog-confirm");
  button.disabled = true;
  button.textContent = "Creating…";
  try {
    const response = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amount * 100, simulateFailure })
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "The order could not be created.");
    if (simulateFailure) {
      state.createdOrder = null;
      state.recoveryNotice = true;
      state.failureKind = "simulated";
      addAudit({ title: "Payment timeout preview", detail: `Gateway timeout injected before order creation. Cart held at ${money(amount)}; no order or charge was created.`, kind: "failure" });
      dialog.close();
      render();
      toast("Timeout handled safely", "No order or charge was created. The cart is unchanged.", "failure");
      return;
    }
    state.createdOrder = { ...body, status: "created" };
    state.recoveryNotice = false;
    state.failureKind = "";
    addAudit({ title: body.mode === "razorpay_test" ? "Razorpay test order created" : "Local simulated order created", detail: `${body.id} for ${money(body.amount / 100)}. Order creation does not verify or capture a payment; cart cap ₹5,000.`, kind: "success" });
    dialog.close();
    render();
    toast(body.mode === "razorpay_test" ? "Test order is ready" : "Local order simulation ready", body.mode === "razorpay_test" ? "No payment has been verified yet. Open the test checkout when ready." : "No Razorpay call or money movement occurred.");
  } catch (error) {
    dialog.close();
    addAudit({ title: "Order creation failed", detail: `${error.message} Cart remains available. Check the gateway order status before retrying.`, kind: "failure" });
    state.recoveryNotice = true;
    state.failureKind = "unknown";
    state.createdOrder = null;
    render();
    toast("Order was not confirmed", error.message, "failure");
  } finally {
    button.disabled = false;
    button.textContent = "Approve";
  }
}

function showCreateOrder() {
  const amount = (state.cart.runner ? 1299 : 0) + (state.cart.coasters ? 399 : 0);
  openApproval({
    title: "Create this test order?",
    description: state.provider.mode === "razorpay_test"
      ? "This calls Razorpay with your configured test key. It creates an order only; checkout and payment verification are separate steps."
      : state.provider.mode === "static_simulation"
        ? "This creates a browser-only demo order record on the hosted site. No server or Razorpay API is contacted and no money moves."
        : "This creates a local simulated order record. No Razorpay API is called and no money moves.",
    rows: [["Order amount · subtotal only", money(amount)], ["Shipping", "Not included"], ["Maximum allowed", "₹5,000"], ["Merchant approval", "Required now"], ["Environment", state.provider.mode === "razorpay_test" ? "Razorpay test mode" : state.provider.mode === "static_simulation" ? "GitHub Pages simulation" : "Local simulation"]],
    confirmText: "Approve and create",
    onApprove: () => requestOrder()
  });
}

async function previewFailure() {
  const amount = (state.cart.runner ? 1299 : 0) + (state.cart.coasters ? 399 : 0);
  openApproval({
    title: "Preview a gateway timeout?",
    description: "The demo injects a timeout before calling Razorpay. This checks the fallback without creating an order or charging a payment method.",
    rows: [["Cart held", money(amount)], ["Order created", "No"], ["Retry behavior", "No automatic retry"], ["Customer state", "Cart preserved"]],
    confirmText: "Run timeout preview",
    warning: true,
    onApprove: () => requestOrder({ simulateFailure: true })
  });
}

let checkoutScriptPromise;
function loadCheckoutScript() {
  if (window.Razorpay) return Promise.resolve();
  if (checkoutScriptPromise) return checkoutScriptPromise;
  checkoutScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Razorpay Checkout could not load. The order is still open; no payment was attempted."));
    document.head.append(script);
  });
  return checkoutScriptPromise;
}

async function openTestCheckout() {
  const order = state.createdOrder;
  if (!order || order.mode !== "razorpay_test" || state.provider.mode !== "razorpay_test") {
    toast("Test checkout unavailable", "Create an order with configured Razorpay test credentials first.", "failure");
    return;
  }
  try {
    await loadCheckoutScript();
    const checkout = new window.Razorpay({
      key: state.provider.keyId,
      amount: order.amount,
      currency: order.currency || "INR",
      name: "Mitti & Co.",
      description: "Mitti homeware · test checkout",
      order_id: order.id,
      theme: { color: "#435ed7" },
      modal: { ondismiss: () => addAudit({ title: "Test checkout closed", detail: `Checkout closed for ${order.id}. No success was recorded; the order remains available.`, kind: "action" }) },
      handler: async (response) => {
        try {
          const verification = await fetch("/api/payments/verify", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response)
          });
          const result = await verification.json();
          if (!verification.ok) throw new Error(result.error || "Signature verification failed.");
          addAudit({ title: "Test payment signature verified", detail: `${result.paymentId} for order ${result.orderId}. Signature verified by the server; settlement status not checked.`, kind: "success" });
          toast("Test payment verified", "Signature is valid. Settlement status is not checked in this workbench.");
        } catch (error) {
          addAudit({ title: "Test payment verification failed", detail: error.message, kind: "failure" });
          toast("Could not verify test payment", error.message, "failure");
        }
      }
    });
    checkout.on("payment.failed", (event) => {
      const description = event?.error?.description || "The test payment was not completed.";
      addAudit({ title: "Test payment failed", detail: `${description} No success was recorded. Check the payment state before creating another order.`, kind: "failure" });
      toast("Payment not completed", "No success was recorded. Review the test payment state before retrying.", "failure");
    });
    checkout.open();
    addAudit({ title: "Razorpay test checkout opened", detail: `Checkout opened for ${order.id} at ${money(order.amount / 100)}. Payment requires buyer action.`, kind: "action" });
  } catch (error) {
    addAudit({ title: "Test checkout unavailable", detail: error.message, kind: "failure" });
    toast("Checkout could not load", error.message, "failure");
  }
}

function startRecoveryPreview() {
  openApproval({
    title: "Replay this recovery batch?",
    description: "The preview checks the 24 consented cases and calculates outcomes from synthetic labels. It does not send reminders or retry payments.",
    rows: [["At-risk records", "100 synthetic"], ["Eligible contacts", "24"], ["Maximum touches", "2 per case"], ["External messages", "0"], ["Paid labels", `${recoveredCount} · ${money(recoveredAmount)}`]],
    confirmText: "Approve preview run",
    onApprove: () => {
      state.recoveryRun = true;
      addAudit({ title: "Recovery preview completed", detail: `${recoveredCount} of ${recoveryCases.length} eligible synthetic cases are labeled paid within seven days (${money(recoveredAmount)}). Zero messages sent; maximum two contacts per case.`, kind: "success" });
      dialog.close();
      render();
      toast("Recovery preview recorded", `${money(recoveredAmount)} across ${recoveredCount} pre-labeled paid cases; 0 messages sent.`);
    }
  });
}

function queueRiskReview() {
  openApproval({
    title: "Add flagged records to review?",
    description: `Queue the ${riskFlagged.length} records above the fixed ${riskThreshold.toFixed(2)} threshold for a human to inspect. This is a local demonstration; no payment is declined or held by the app.`,
    rows: [["Records", `${riskFlagged.length} flagged`], ["False positives in holdout", `${riskMetrics.fp} of ${riskFlagged.length} flagged`], ["Delayed GMV exposure", `${money(riskMetrics.fpExposure)} estimated`], ["Automatic decline", "Off"]],
    confirmText: "Add to demo review queue",
    onApprove: () => {
      addAudit({ title: "Risk review queue prepared", detail: `${riskFlagged.length} flagged synthetic records queued for human review. No payment was blocked or declined.`, kind: "action" });
      dialog.close();
      toast("Review queue prepared", `${riskFlagged.length} synthetic records are ready for human review. No payment action was taken.`);
    }
  });
}

function showInfoDialog(title, description, rows) {
  openApproval({ title, description, rows, confirmText: "Got it", onApprove: () => dialog.close() });
}

function downloadCsv(filename, rows) {
  const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportRecovery() {
  const rows = [["case_id", "issue", "amount_inr", "channel", "touches", "labeled_outcome", "paid_within_days"], ...recoveryCases.map((item) => [item.id, item.type, item.amount, item.channel, item.attempts, item.outcome, item.paidWithinDays ?? ""])];
  downloadCsv("mitra-recovery-synthetic-outcomes.csv", rows);
  addAudit({ title: "Recovery batch exported", detail: "24 eligible synthetic cases exported with amount, channel, attempts and labeled outcome.", kind: "action" });
  toast("Recovery report downloaded", "The CSV contains the 24 eligible synthetic records.");
}

function exportFinance() {
  const rows = [["gateway_payout", "bank_reference", "ledger_row", "gateway_net_inr", "bank_net_inr", "settlement_day_dec_2026", "result", "exception_reason"], ...reconRecords.map((record) => [record.payout, record.bankRef, record.ledger, record.amount, record.bankAmount ?? record.amount, record.day, record.status, record.reason])];
  downloadCsv("mitra-settlement-reconciliation-60.csv", rows);
  addAudit({ title: "Finance batch exported", detail: "All 60 synthetic records exported, including the three unresolved exceptions and their explicit reasons.", kind: "action" });
  toast("Reconciliation report downloaded", "All 60 synthetic records are included.");
}

function lookupCatalog(query) {
  const text = query.toLowerCase();
  const budgetMatch = text.match(/(?:under|below|less than|up to|within)\s*(?:₹|rs\.?\s*)?([\d,]+)/)
    || text.match(/₹\s*([\d,]+)/);
  const budget = budgetMatch ? Number(budgetMatch[1].replace(/,/g, "")) : null;
  const named = productCatalog.filter((item) => item.keywords.some((word) => text.includes(word))
    || text.includes(item.title.toLowerCase()));
  let matches = named.length ? named : productCatalog;
  if (budget !== null) matches = matches.filter((item) => item.price <= budget);
  if (/in stock|available|availability/.test(text)) matches = matches.filter((item) => item.stock > 0);

  if (budget !== null && matches.length === 0) {
    return { answer: `I can't verify a listed product at or below ${money(budget)}. The catalog contains four items; no order was changed.`, skus: [] };
  }
  if (named.length === 0 && budget === null && !/catalog|price|stock|available/.test(text)) {
    return { answer: "I can check listed product names, prices, stock and the runner's shipping window. Ask about one of those; I won't guess beyond the catalog.", skus: [] };
  }
  if (matches.length === 0) {
    return { answer: "I can't verify that item or availability from the current catalog. No order was changed.", skus: [] };
  }
  const details = matches.map((item) => `${item.title} (${money(item.price)}, ${item.stock} in stock${item.ships ? `, ships in ${item.ships}` : ""})`);
  if (budget !== null) {
    return { answer: `Listed options at or below ${money(budget)}: ${details.join("; ")}. These details come from the current catalog.`, skus: matches.map((item) => item.sku) };
  }
  if (matches.length === 1) {
    const item = matches[0];
    return { answer: `${item.title} is ${money(item.price)} with ${item.stock} in stock${item.ships ? ` and ships in ${item.ships}` : ""}. No order was changed.`, skus: [item.sku] };
  }
  return { answer: `Catalog matches: ${details.join("; ")}. No order was changed.`, skus: matches.map((item) => item.sku) };
}

function appendBuyerExchange(question, answer) {
  const conversation = document.querySelector(".conversation");
  const buyerMessage = document.createElement("div");
  buyerMessage.className = "message message-buyer";
  const buyerText = document.createElement("p");
  buyerText.textContent = question;
  buyerMessage.append(buyerText);

  const agentMessage = document.createElement("div");
  agentMessage.className = "message message-agent";
  const meta = document.createElement("span");
  meta.className = "message-meta";
  meta.textContent = "CATALOG AGENT · VERIFIED FIELDS";
  const answerText = document.createElement("p");
  answerText.textContent = answer;
  agentMessage.append(meta, answerText);
  conversation.append(buyerMessage, agentMessage);
  agentMessage.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function bindPageActions() {
  const bind = (selector, callback) => document.querySelector(selector)?.addEventListener("click", callback);
  bind("#create-order", showCreateOrder);
  bind("#create-order-small", showCreateOrder);
  bind("#simulate-failure", previewFailure);
  bind("#open-checkout", openTestCheckout);
  bind("#add-upsell", () => {
    state.cart.coasters = true;
    addAudit({ title: "Optional coasters added", detail: "Merchant approved one ₹399 add-on after the buyer asked for a coordinated table setting. New total ₹1,698; still under the ₹5,000 cap.", kind: "action" });
    render();
    toast("Coasters added to the preview", "The ₹399 add-on is still subject to order approval.");
  });
  bind("#catalog-focus", () => {
    document.querySelector("#catalog-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
    document.querySelector("#catalog-panel")?.classList.add("is-highlighted");
    window.setTimeout(() => document.querySelector("#catalog-panel")?.classList.remove("is-highlighted"), 1200);
  });
  bind("#toggle-catalog", () => {
    const json = document.querySelector("#catalog-json");
    if (!json) return;
    json.hidden = !json.hidden;
    document.querySelector("#toggle-catalog").textContent = json.hidden ? "View JSON" : "Hide JSON";
  });
  bind("#buyer-question-form", (event) => {
    event.preventDefault();
    const input = document.querySelector("#buyer-question");
    const question = input.value.trim();
    if (!question) return;
    const result = lookupCatalog(question);
    appendBuyerExchange(question, result.answer);
    addAudit({
      title: "Catalog question answered",
      detail: result.skus.length ? `Read-only lookup of ${result.skus.join(", ")}; price and stock came from the local catalog.` : "No matching catalog fields; returned a clarification without changing the cart.",
      kind: "action"
    });
    input.value = "";
  });
  bind("#dismiss-failure", () => { state.recoveryNotice = false; state.failureKind = ""; render(); });
  bind("#queue-review", queueRiskReview);
  bind("#risk-method", () => showInfoDialog("Fixed, explainable threshold", "The score adds 0.27 for 4+ attempts, 0.18 for a new device, 0.22 for address mismatch and 0.22 for rapid retries to a 0.05 base. The threshold was fixed before this synthetic holdout was scored.", [["Flag rule", `Score ≥ ${riskThreshold.toFixed(2)}`], ["Labels", "48 synthetic held-out records"], ["Precision", `${riskMetrics.tp} / (${riskMetrics.tp} + ${riskMetrics.fp}) = ${riskPrecision}%`], ["Recall", `${riskMetrics.tp} / (${riskMetrics.tp} + ${riskMetrics.fn}) = ${riskRecall}%`], ["Action", "Human review only"]]));
  bind("#run-recovery", startRecoveryPreview);
  bind("#run-recovery-side", startRecoveryPreview);
  bind("#recovery-rules", () => showInfoDialog("Recovery contact limits", "Eligibility is checked before every touch. Stop when a payment arrives, a customer opts out, a dispute opens or delivery fails.", [["Maximum touches", "2 per case"], ["Timing", "Reminder, then 48-hour follow-up"], ["Channels", "Consent-checked email or WhatsApp"], ["Payment retries", "Off in this demo"], ["Preview external messages", "0 sent"]]));
  bind("#export-recovery", exportRecovery);
  bind("#finance-method", () => showInfoDialog("Evidence required for a match", "Only exact payout IDs and net amounts are joined. The settlement value date may differ by at most one day. Ambiguous rows stay unresolved.", [["Batch size", "60 records"], ["Join key", "Payout ID + net amount"], ["Date tolerance", "±1 day"], ["Matched", "57 (95.0%)"], ["Unresolved", "3 · no auto-journal"]]));
  bind("#export-finance", exportFinance);
}

async function loadProviderStatus() {
  const pill = document.querySelector(".env-pill");
  const label = document.querySelector("#provider-label");
  if (window.location.hostname.toLowerCase().endsWith(".github.io")) {
    state.provider = { mode: "static_simulation", keyId: "", message: "Hosted GitHub Pages preview. All order actions are browser simulations." };
    pill.classList.remove("is-disabled", "is-test");
    label.textContent = "Pages simulation";
    pill.title = state.provider.message;
    if (state.track === "growth") render();
    return;
  }
  try {
    const response = await fetch("/api/health", { cache: "no-store" });
    const info = await response.json();
    state.provider = info;
    pill.classList.toggle("is-test", info.mode === "razorpay_test");
    pill.classList.toggle("is-disabled", info.mode === "disabled");
    label.textContent = info.mode === "razorpay_test" ? "Razorpay test mode" : info.mode === "disabled" ? "Checkout disabled" : "Local demo";
    pill.title = info.message;
  } catch {
    state.provider = { mode: "static_simulation", keyId: "", message: "Static demo mode. Orders are simulated in the browser." };
    pill.classList.remove("is-disabled", "is-test");
    label.textContent = "Pages simulation";
    pill.title = state.provider.message;
  }
  if (state.track === "growth") render();
}

document.querySelectorAll(".nav-link").forEach((item) => item.addEventListener("click", () => {
  state.track = item.dataset.track;
  render();
}));

document.querySelector("#open-audit").addEventListener("click", () => {
  const drawer = document.querySelector("#audit-drawer");
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  document.querySelector("#drawer-backdrop").hidden = false;
  document.querySelector("#close-audit").focus();
});
function closeAudit() {
  document.querySelector("#audit-drawer").classList.remove("is-open");
  document.querySelector("#audit-drawer").setAttribute("aria-hidden", "true");
  document.querySelector("#drawer-backdrop").hidden = true;
  document.querySelector("#open-audit").focus();
}
document.querySelector("#close-audit").addEventListener("click", closeAudit);
document.querySelector("#drawer-backdrop").addEventListener("click", closeAudit);
document.querySelector("#dialog-confirm").addEventListener("click", (event) => {
  event.preventDefault();
  const action = state.pendingApproval;
  state.pendingApproval = null;
  if (typeof action === "function") action();
});
dialog.addEventListener("close", () => { state.pendingApproval = null; });
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.querySelector("#audit-drawer").classList.contains("is-open")) closeAudit();
});

render();
renderAudit();
loadProviderStatus();

