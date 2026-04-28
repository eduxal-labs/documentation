---
title: Error Handling
description: Shared error handling conventions and best practices for clients integrating with Eduxal APIs.
---

All Eduxal API endpoints return errors in a consistent format. This page describes that format, the categories of errors you will encounter, and the recommended handling strategy for each.

---

## 1. Error Response Format

Every error response from an Eduxal API endpoint returns a JSON object with a single `message` field:

```json
{
  "message": "human-readable error message"
}
```

The HTTP status code is the primary signal of what went wrong. The `message` field provides the specific reason within that category and is intended for logging and debugging — not for programmatic branching.

:::note
Some low-level request validation failures (e.g., a missing `Content-Type` header or a completely unparseable body) may return a plain-text response rather than JSON. Always parse the response body defensively and treat the HTTP status code as the authoritative signal.
:::

---

## 2. Error Categories

| Status range | Category | What it means |
|---|---|---|
| `2xx` | Success | The request was accepted and processed. |
| `4xx` | Client error | The request was invalid, unauthorized, or in conflict with server state. The same request will not succeed without modification. |
| `5xx` | Server error | An unexpected failure occurred on the server side. The request may have been valid — retry with backoff. |

---

## 3. Client Error Handling Principles

Handle each `4xx` status code distinctly. Generic "something went wrong" messages are not appropriate for client errors — the cause is specific and usually actionable.

| Status | Name | Recommended client action |
|---|---|---|
| `400` | Bad Request | Validate inputs before sending. Inspect the `message` field and surface a specific, user-friendly error. Do not retry without fixing the input. |
| `401` | Unauthorized | Token is missing or expired. Attempt a token refresh (`GET /auth/refresh`). If refresh fails, redirect to the authentication flow. |
| `403` | Forbidden | The correct `Authorization` header is present but the wrong token type was used. Check the endpoint's token requirements in the API reference. Do not retry with the same token. |
| `404` | Not Found | The requested resource does not exist. In some cases (e.g., `DELETE /sessions/{id}`), a `404` can safely be treated as success. Verify resource identifiers before retrying. |
| `409` | Conflict | A duplicate resource exists. Show a specific message to the user (e.g., "This phone number is already registered"). Do not retry. |
| `415` | Unsupported Media Type | The `Content-Type: application/json` header is missing. Set it on all requests that include a JSON body. |
| `422` | Unprocessable Entity | Required fields are missing or fail validation. Ensure all required fields are present and correctly typed before retrying. |
| `429` | Too Many Requests | A cooldown or rate limit is in effect. Implement exponential backoff. For OTP flows, show a countdown timer displaying the seconds remaining before the user can retry. |

---

## 4. Retry Guidance

| Status | Retry? | Strategy |
|---|---|---|
| `400` | No | Fix the input before retrying. |
| `401` (expired token) | Yes — once | Refresh the token, then retry the original request. If refresh fails, re-authenticate. |
| `401` (no token) | No | Begin the authentication flow. |
| `403` | No | Check the correct token type for this endpoint. |
| `404` | No | Handle as not found. Some endpoints treat `404` as success — see the endpoint's documentation. |
| `409` | No | Inform the user that the resource already exists. |
| `415` | No | Add `Content-Type: application/json` to the request. |
| `422` | No | Fix missing or invalid fields before retrying. |
| `429` | Yes | Wait for the cooldown window to expire, then retry. Never retry in a tight loop. |
| `500` | Yes | Exponential backoff: 2 s → 4 s → 8 s. After 3 failed attempts, surface a generic error and stop retrying automatically. |

---

## 5. Exponential Backoff for Server Errors

When a `5xx` response is received, retry using the following schedule:

| Attempt | Wait before retry |
|---|---|
| 1st retry | 2 seconds |
| 2nd retry | 4 seconds |
| 3rd retry | 8 seconds |
| After 3 retries | Stop. Surface a generic error to the user. |

Add a small random jitter (e.g., ±500 ms) to each wait period to avoid thundering-herd scenarios when many clients retry simultaneously.

---

## 6. Never Surface Raw API Errors

The `message` values in API error responses are intended for developers — not end users. Always map API error messages to user-friendly strings in the UI:

| API message | User-facing message (example) |
|---|---|
| `unauthorized` | "Your session has expired. Please sign in again." |
| `record already exists` | "This phone number is already registered." |
| `invalid verification code` | "The code you entered is incorrect. Please try again." |
| `too many requests, Please slow down` | "Please wait before requesting a new code." |
| `internal server error` | "Something went wrong on our end. Please try again shortly." |

Raw error messages should only appear in developer logs and debug output.

---

## 7. OTP-Specific Error Handling

OTP verification errors require special handling due to the stateful nature of the verification flow:

- **Expired code (`400`, `verification code not found`)** — The OTP window has closed. Prompt the user to request a new code and restart the send → verify cycle.
- **Invalid code (`400`, `invalid verification code`)** — The submitted code does not match. Allow a limited number of retries (e.g., 3 attempts), then reset the flow and require the user to request a fresh code.
- **Cooldown (`429`, `too many requests, Please slow down`)** — The 60-second resend cooldown has not elapsed. Disable the resend control and display a countdown timer. Re-enable the control only after the cooldown expires.
- **No active request (`404`, `verification code not found`)** — No pending verification exists for this phone number. The user must restart the flow from the OTP send step.

---

## Related

- [Status Codes](./status-codes.md) — Full HTTP status code reference with internal error identifiers
- [Auth Conventions](./auth-conventions.md) — Token-specific error behavior and token scoping rules
- [Integration Guide](../services/authentication/integration-guide.md) — Frontend integration patterns, token storage, and refresh strategies