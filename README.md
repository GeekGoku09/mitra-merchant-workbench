# Mitra merchant workbench

A small, local hackathon demo covering all four tracks in one merchant console.
It uses no dependencies beyond Node.js and the browser.

## Run it

1. Install Node.js 20 or later.
2. Run `npm start` in this folder.
3. Open [http://127.0.0.1:4173](http://127.0.0.1:4173).

With no `.env` file, the app uses a local simulation. It does not contact
Razorpay or move money.

## GitHub Pages

The included Actions workflow publishes the static workbench from the `main`
branch. The hosted page automatically switches to browser-only simulation:
catalog lookup, all four tracks, CSV exports, audit entries, simulated orders
and the timeout preview work without a server. No payment API is called from
the hosted page. Razorpay test checkout is available only when running the
local Node server with test credentials.

The repository must use **GitHub Actions** as its Pages publishing source. The
first successful workflow run publishes the site; later pushes to `main`
redeploy it.

## Razorpay test checkout

To create a Razorpay test order and open Razorpay Checkout in test mode:

1. Copy `.env.example` to `.env`.
2. Add both `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` from a Razorpay **test**
   account. The key ID must start with `rzp_test_`.
3. Restart the server.
4. Approve a test order, then explicitly open checkout.

The secret stays on the server. The server rejects live-key IDs, limits each
order to ₹5,000, and verifies the Checkout payment signature. It does not
check settlement status or process webhooks. A test order is not a captured
payment. Never put a production key in this demo.

## Tracks in the workbench

- **01 · AI Growth & Agentic Commerce:** readable product catalog, explained
  optional add-on, bounded cart, approval before test order and checkout, and a
  safe timeout preview. The timeout preview stops before making an API call.
- **02 · AI Risk Manager:** fixed 0.70 threshold over a 48-record synthetic
  holdout. Confusion matrix: TP 9, FP 3, FN 2, TN 34; precision 75.0%, recall
  81.8%, accuracy 89.6%. All flagged cases go to a review queue; none are
  declined automatically. The ₹3,810 false-positive figure is delayed GMV,
  not an estimate of permanent loss. The score starts at 0.05 and adds 0.27
  for 4+ attempts, 0.18 for a new device, 0.22 for an address mismatch and
  0.22 for rapid retries.
- **03 · AI Revenue Recovery:** a 100-record synthetic batch with 24 eligible
  cases. Seventeen source outcomes are labeled paid within seven days, totaling
  ₹38,740. Each paid case has a synthetic payment day in the downloadable CSV.
  The approved preview calculates this result but sends no message and does
  not retry payments. Contact ceilings and stop rules are shown in the UI.
- **04 · AI Finance Controller:** a deterministic 60-row reconciliation batch.
  Fifty-seven rows match (95.0%); three explicit exceptions stay unresolved.
  The CSV download contains all 60 records.

## Demo boundaries

The risk, recovery and finance data is synthetic. Audit entries live in browser
memory and clear on refresh. The workbench is a demonstration, not a production
merchant integration: it has no webhook handler, durable audit store, address
collection, shipping calculation, or live communications adapter. Payment
verification confirms a Razorpay signature only; it does not establish
settlement or fulfillment. The product conversation is a deterministic catalog
lookup, not an LLM response.
