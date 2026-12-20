# Solana Log Batch API

Compare 2–20 Solana transaction or simulation log captures against the first capture. The API reports per-program invocation counts, success, failure, incomplete frames and maximum depth. It omits raw log messages from results. Review inputs for sensitive information before sending them.

## Live service

- [Service instructions](https://solana-log-batch-api.pages.dev/)
- [Free example request and result](https://solana-log-batch-api.pages.dev/example)
- [Payment information](https://solana-log-batch-api.pages.dev/.well-known/paycheck.json)

POST JSON to `/v1/compare`. The service requests 0.10 USDC on Base through x402 V2. An unsigned request returns HTTP 402 with the payment terms. Use an x402-compatible client and check the amount and recipient before authorizing payment. The service does not execute transactions for callers.

## Development

Run `npm ci`, `npm test` and `npm run build`. The build produces `dist/_worker.js` for Cloudflare Pages advanced mode. Deploy with `wrangler pages deploy dist --project-name solana-log-batch-api --branch main` from an authorized Cloudflare account.

For a scoped integration review, email jeremy@jeremycarter.ca. The C$1,000 offer covers one integration, a prioritized report and a walkthrough. Agree on scope and timing first.
