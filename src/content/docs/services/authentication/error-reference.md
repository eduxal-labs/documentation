---
title: Error Reference
description: Complete reference of error responses for the Eduxal Authentication service.
---

## Error Response Format

Most errors from the Authentication service return a JSON body with a single `message` field:

```json
{
  "message": "error message here"
}
```

Some request validation errors (e.g. missing or malformed `Content-Type`, or unparseable JSON bodies) may return plain-text responses instead of JSON.

---

## Token Extraction Errors

These errors apply to **every endpoint that requires authentication**. They are returned before any endpoint-specific logic runs.

| Status | Message | Cause | Client Handling |
|--------|---------|-------|-----------------|
| `401` | `unauthorized` | `Authorization` header is missing, does not use the `Bearer` prefix, or the token has expired. | Prompt the user to sign in again. If you hold a refresh token, attempt `GET /auth/refresh` first. |
| `403` | `permission denied` | The token is valid but is the wrong type for this endpoint (e.g. a refresh token or setup token was sent where an access token is required). | Do not retry with the same token. Use the correct token type for the endpoint. |

---

## Validation Errors (400)

These errors indicate that the request body or a path parameter did not pass validation.

| Status | Message | Cause | Client Handling |
|--------|---------|-------|-----------------|
| `400` | `invalid phone number. Make sure to include country code` | The supplied phone number is not a valid E.164 number (must start with `+` and contain only digits). | Show a validation message and ask the user to re-enter the phone number in E.164 format, e.g. `+1234567890`. |
| `400` | `invalid verification code` | The submitted OTP does not match the stored code. | Show an error and let the user re-enter the OTP. If the code has expired, re-initiate the flow to get a fresh OTP. |
| `400` | `invalid id` | A path parameter (e.g. session `id`) is not in the expected identifier format. | Ensure you are reading the `id` value directly from a previous API response. |
| `400` | `invalid token` | The provided token is malformed or cannot be decoded. | Discard the token and require the user to sign in again. |
| `400` | `nothing new to update` | The value submitted already matches the currently stored value (e.g. renaming to the same name, or requesting a phone change to the current phone number). | Inform the user that no change is needed; the current value is already up to date. |
| `415` | *(request validation error)* | `Content-Type` header is not `application/json` on an endpoint that expects a JSON body. | Set `Content-Type: application/json` on the request. |
| `422` | *(request validation error)* | A required field is missing from the JSON body, or a field has the wrong type. | Check the request body against the endpoint's parameter table and ensure all required fields are present and correctly typed. |

---

## OTP / Verification Errors (400 / 404)

These errors relate to the one-time password (OTP) flow used by login, phone-change, and account deletion.

| Status | Message | Cause | Client Handling |
|--------|---------|-------|-----------------|
| `400` | `invalid verification code` | The OTP submitted does not match the stored code, or is being applied to the wrong phone number. | Let the user re-enter the code. If the code has expired, restart the initiation step. |
| `404` | `verification code not found` | No active OTP request was found for the supplied phone number. The request may have expired or was never initiated. | Re-initiate the relevant flow (e.g. call `POST /auth/login`, `POST /user/change-phone`, or `DELETE /user`) to send a fresh OTP. |

---

## Authentication & Authorization Errors (401 / 403)

| Status | Message | Cause | Client Handling |
|--------|---------|-------|-----------------|
| `401` | `unauthorized` | Authentication is missing, invalid, or the token has expired. | Attempt a token refresh via `GET /auth/refresh`. If that also fails, redirect the user to the sign-in flow. |
| `403` | `permission denied` | The authenticated client is not permitted to perform this action. This includes sending the wrong token type, or attempting to modify a resource belonging to another user. | Do not retry. Use the correct token type, or inform the user they do not have permission. |

---

## Not Found Errors (404)

| Status | Message | Cause | Client Handling |
|--------|---------|-------|-----------------|
| `404` | `user not found` | The user account associated with the token no longer exists. This can happen if the account was deleted after the token was issued. | Clear local credentials and redirect the user to the sign-in screen. |
| `404` | `invalid session` | The referenced session could not be found. | Treat as a successful deletion (the session is no longer active). Refresh your session list if displaying sessions in a UI. |
| `404` | `verification code not found` | No active verification request could be found for the supplied phone number. | Re-initiate the flow to generate a fresh OTP. |

---

## Conflict Errors (409)

| Status | Message | Cause | Client Handling |
|--------|---------|-------|-----------------|
| `409` | `record already exists` | A conflicting record already exists. Most commonly: the phone number you are trying to assign is already registered to another account. | Inform the user that this phone number is already in use and ask them to provide a different one. |

---

## Rate Limit Errors (429)

| Status | Message | Cause | Client Handling |
|--------|---------|-------|-----------------|
| `429` | `too many requests, Please slow down` | Too many similar requests were made in a short period. OTP delivery endpoints enforce a 60-second cooldown between successful sends to the same phone number. | Display a message informing the user they must wait before requesting a new code. Use the cooldown window (60 seconds) to drive a countdown timer in your UI. |

---

## Server Errors (500)

| Status | Message | Cause | Client Handling |
|--------|---------|-------|-----------------|
| `500` | `internal server error` | An unexpected server-side error occurred. | Display a generic error message. Retry the request once after a short delay; if the error persists, surface it to the user and do not retry automatically in a loop. |

---

## General Client Guidance

- **Always check `status`** on user objects returned in responses before enabling privileged actions in your application.
- **Token expiry**: Access tokens are valid for 2 days; refresh tokens for 52 days; setup tokens for 15 minutes. Build token-refresh logic around the `401 unauthorized` response.
- **OTP cooldown**: All OTP-sending endpoints share a 60-second cooldown per target phone number. Use this to drive UI feedback (e.g. a disabled "Resend" button with a countdown).
- **Idempotent deletes**: `DELETE /sessions/{id}` returns `200` even if the session does not exist. You do not need to pre-check for existence before deleting.