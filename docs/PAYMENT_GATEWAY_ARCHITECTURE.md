# BABAGI Payment Gateway Architecture

Status: Approved design baseline
Branch: `security-hardening/free-plan`
Production status: Not deployed; no production database changes authorized.

## 1. Product decision

BABAGI uses a gateway-neutral payment integration. Xendit, Midtrans, and other supported providers can be added behind provider adapters. Only one provider is active for new payment sessions at a time; changing the active provider is configuration, not a booking-flow rewrite.

Public payment must not use manual bank-transfer instructions or proof-upload flows. The gateway owns the customer-facing payment methods and checkout experience.

## 2. Payment lifecycle

1. Public booking is created through the existing trusted booking flow.
2. The booking invoice is issued and accessed through a high-entropy, revocable public token.
3. The invoice page requests a payment session for one of the allowed purposes: `booking_fee`, `full_payment`, or `balance`.
4. The server loads the invoice and booking, calculates the payable amount, checks outstanding balance and booking state, and creates an idempotent payment attempt.
5. The active provider adapter creates a checkout session. The browser receives only the provider's public checkout URL/token and safe display fields.
6. The provider calls the server webhook.
7. The webhook authenticates the provider message, deduplicates it, checks provider order/transaction identity, amount, currency, invoice, and allowed state transition, then records settlement through a trusted server-side path.
8. Verified payment events update the existing payment ledger; the existing booking and invoice synchronization triggers recalculate balances and booking state.

The browser must never choose or submit the authoritative amount, booking status, invoice status, or settlement status.

## 3. Provider adapter contract

Each provider adapter implements:

- `createCheckout({ orderId, amount, currency, description, customer, returnUrls, metadata })`
- `parseWebhook(request)`
- `verifyWebhook(request, parsedEvent)`
- `getPaymentStatus(providerTransactionId)` when the provider supports authoritative status lookup
- `mapStatus(providerStatus)`

Normalized internal states:

- `created`
- `pending`
- `paid`
- `failed`
- `expired`
- `cancelled`
- `refunded`

Unknown provider states must remain non-settled and must never mark an invoice as paid.

## 4. API surface

- `POST /payments/create` — create/reuse an idempotent checkout session for a public invoice token and payment purpose.
- `GET /payments/:id` — return safe payment-attempt status for the invoice owner.
- `POST /payments/webhooks/:provider` — receive and verify provider notifications.
- `POST /payments/:id/expire` — expire an eligible pending attempt through a trusted server path.
- `GET /payments/providers` — return enabled public provider capabilities, never secrets.

Provider selection is server-side configuration. Public clients cannot select an arbitrary provider or access provider credentials.

## 5. Security and accounting invariants

- Keep provider secrets exclusively in server-side Supabase Edge Function secrets.
- Validate Xendit callback authentication and Midtrans notification signatures according to each provider's current official documentation.
- Use high-entropy invoice tokens; store only a cryptographic hash where feasible; support expiry/revocation and rate limiting.
- Recalculate amounts from invoice/booking snapshots on the server.
- Enforce idempotency for client retries and provider webhook retries.
- Reject mismatched amount, currency, invoice, order ID, or transaction identity.
- Treat duplicate and out-of-order notifications safely.
- Only authenticated, validated settlement may set payment verification metadata.
- Do not allow public clients to write payment rows or mark payments as paid.
- Preserve append-only transaction details and existing booking/invoice ledger triggers.
- Never log secrets, full payment credentials, or unnecessary personal data.

## 6. Existing schema integration and blockers

The canonical migration already includes invoice traceability and gateway fields on `public.payments`, including provider, transaction/order IDs, gateway status, idempotency key, payment purpose, and gateway payload.

The current invoice frontend calls `get_public_invoice_by_token` and `get_public_invoice_by_booking`, but these RPC definitions were not found in the canonical active migration. These functions must be implemented and tested before public invoice payment is enabled.

The existing payment integrity trigger requires `verified_at` and `verified_by` to be set or cleared together. Automated gateway settlement therefore needs a deliberate trusted service-actor design or a narrowly scoped service-role settlement function with auditable provenance. Do not bypass the trigger or invent a human verifier.

Existing invoice and booking synchronization relies on verified payment rows. The gateway webhook must feed that ledger rather than creating a separate competing balance calculation.

## 7. Implementation sequence

1. Implement and test secure public invoice token issuance, lookup, expiry, and revocation.
2. Implement a server-side payment-intent and idempotency layer.
3. Define provider adapter contract and disabled provider configuration.
4. Implement provider webhook authentication, event deduplication, and state mapping.
5. Resolve trusted automated settlement provenance without weakening payment integrity.
6. Connect the public invoice checkout action.
7. Add isolated sandbox tests for retries, duplicate/out-of-order webhooks, mismatched amounts, invalid signatures, expiry, partial payment, full payment, and refunds.
8. Enable a real provider only after credentials are configured and sandbox tests pass.

## 8. Explicit exclusions

- No manual bank transfer instructions as a public payment workflow.
- No proof-of-transfer upload.
- No provider secrets in frontend code or CMS content.
- No production database migration, production Edge Function deployment, production credential setup, or merge to `main` as part of this branch work without separate authorization.
