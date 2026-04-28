---
title: Status Codes
description: HTTP status codes used across Eduxal APIs and what they mean for clients.
---

All Eduxal API responses use standard HTTP status codes to indicate the outcome of a request. Error responses include a JSON body with a `message` field that describes the specific issue:

```json
{ "message": "error message string" }
```

Some request validation errors (e.g., malformed JSON or missing `Content-Type`) may return a plain-text body instead of JSON. Clients should treat the HTTP status code as the primary signal and parse the body defensively.

---

## Success Codes (2xx)

| Code | Name | When used |
|------|------|-----------|
| 200 | OK | Successful `GET`, `POST`, `PATCH`, and `DELETE` requests. The response body varies by endpoint. |
| 201 | Created | Reserved for future use. Not currently returned by any endpoint. |

---

## Client Error Codes (4xx)

Client errors indicate that the request was invalid, unauthorized, or in conflict with the current state of the server. Retrying the same request without modification will not resolve the issue.

| Code | Name | Typical cause | Recommended client action |
|------|------|---------------|---------------------------|
| 400 | Bad Request | Invalid input — malformed or invalid token (`invalid token`), incorrect OTP (`invalid verification code`), invalid phone number, mismatched values (`nothing new to update`), or malformed JSON body. | Inspect the `message` field and fix the request payload before retrying. |
| 401 | Unauthorized | Missing `Authorization` header, header not prefixed with `Bearer `, or a token that is expired or otherwise invalid. | Re-authenticate by starting the login flow, or call `GET /auth/refresh` to rotate an active refresh token. |
| 403 | Forbidden | The correct `Authorization` header is present but the **wrong token type** was used for the endpoint (e.g., a refresh token on a non-refresh endpoint, or an access token on `POST /auth/setup`). Also returned when the account or session is not permitted to perform the action. | Check that the correct token type is being used for this endpoint. See [Auth Conventions](/reference/auth-conventions) for token scoping rules. |
| 404 | Not Found | The requested resource does not exist — e.g., no active verification code for a phone number (`verification code not found`), no matching user account (`user not found`), or an unknown session ID (`invalid session`). | Verify the resource identifier or start the relevant flow from the beginning. |
| 409 | Conflict | A resource conflict exists — typically a phone number that is already registered to another user (`record already exists`). | Check whether the resource already exists before attempting to create it. |
| 415 | Unsupported Media Type | The request includes a body but the `Content-Type` header is missing or is not `application/json`. | Set `Content-Type: application/json` on all requests that include a JSON body. |
| 422 | Unprocessable Entity | The request body is valid JSON and the `Content-Type` is correct, but required fields are missing or fail validation (e.g., `phone`, `name`, or `device` not provided). | Ensure all required fields are present and correctly typed in the request body. |
| 429 | Too Many Requests | Rate limit or cooldown exceeded. OTP endpoints enforce a 60-second cooldown between successful sends to the same phone number. Repeated requests within this window return `too many requests, Please slow down`. | Wait for the cooldown window to pass, then retry. Do not retry in a tight loop. |

---

## Server Error Codes (5xx)

Server errors indicate an unexpected failure on the Eduxal side. The request may have been valid — the issue is not with the client.

| Code | Name | Typical cause | Recommended client action |
|------|------|---------------|---------------------------|
| 500 | Internal Server Error | An unexpected server-side error occurred — for example, a downstream delivery failure (WhatsApp), a storage error, or an unhandled exception. The response body will contain `{ "message": "internal server error" }`. | Retry the request using exponential backoff. If the error persists, treat it as a service outage and surface an appropriate message to the user. |

---

## Error Code Quick Reference

The following table maps common `message` values from error responses to their HTTP status codes and internal error identifiers.

| Status | Message | Internal code | Meaning |
|--------|---------|---------------|---------|
| 400 | `invalid verification code` | `InvalidVerificationCode` | The submitted OTP does not match the stored code. |
| 400 | `verification code not found` | `VerificationCodeNotFound` | No active verification request exists for this phone. |
| 400 | `invalid phone number. Make sure to include country code` | `InvalidPhoneNumber` | Phone is not a valid E.164 number. |
| 400 | `invalid token` | `InvalidToken` | The token is malformed or cannot be parsed. |
| 400 | `invalid id` | `InvalidId` | A supplied identifier is not in the expected format. |
| 400 | `nothing new to update` | `UptoDate` | The submitted value is the same as the current stored value. |
| 401 | `unauthorized` | `Unauthorized` | Authentication is missing, uses the wrong prefix, or has expired. |
| 403 | `permission denied` | `Forbidden` | Wrong token type, or action is not permitted for this account. |
| 404 | `user not found` | `UserNotFound` | The referenced user account does not exist. |
| 404 | `invalid session` | `InvalidSession` | The referenced session could not be found. |
| 404 | `verification code not found` | `VerificationCodeNotFound` | No active verification request could be found. |
| 409 | `record already exists` | `RecordAlreadyExists` | A conflicting record already exists (e.g., duplicate phone number). |
| 429 | `too many requests, Please slow down` | `SlowDown` | Cooldown window has not elapsed since the last similar request. |
| 500 | `internal server error` | `InternalServerError` | An unexpected server-side failure occurred. |