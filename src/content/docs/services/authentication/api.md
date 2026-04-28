---
title: API Reference
description: Reference documentation for all core authentication endpoints in the Eduxal Authentication service.
---

This page documents the four core authentication endpoints. These endpoints handle the full sign-in and registration flow: sending an OTP, verifying it, completing new-user registration, and rotating tokens.

For a high-level walkthrough of how these endpoints fit together, see [Authentication Flows](./authentication-flows.md).

---

## POST /auth/login

Sends a 6-digit OTP to the specified phone number via WhatsApp. This is the first step of the authentication flow. The OTP is **never** returned in the API response — it arrives on the user's device only.

:::note
No authentication required.
:::

### Request

```http
POST https://auth.eduxal.com/auth/login
Content-Type: application/json

{
  "phone": "<phone-number>"
}
```

### Request parameters

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `phone` | `string` | Yes | E.164 phone number. Must start with `+`. |

### Success response — 200 OK

```json
{
  "phone": "<phone-number>",
  "created": "2025-04-26T07:30:00Z",
  "ttl": "2025-04-26T07:45:00Z"
}
```

| Field | Type | Description |
| --- | --- | --- |
| `phone` | `string` | The phone number the OTP was sent to. |
| `created` | `string` | ISO 8601 timestamp — when the OTP was generated. |
| `ttl` | `string` | ISO 8601 timestamp — when the OTP expires. |

:::caution
The OTP `code` is never present in the response. It is delivered exclusively over WhatsApp.
:::

### Errors

| Condition | Status | Message |
| --- | --- | --- |
| Request body is invalid JSON, or `Content-Type` is missing or not `application/json` | `400` | `Request validation error` |
| `phone` field is missing or fails E.164 validation | `422` | `Request validation error` |
| An OTP was already sent to this phone number within the past 60 seconds | `429` | `too many requests, Please slow down` |
| Downstream delivery or storage error | `500` | `internal server error` |

:::tip
- A new successful request invalidates any previously issued OTP for that phone number.
- The phone number must be registered and able to receive WhatsApp messages.
- Clients should wait at least 60 seconds before retrying if they receive a `429` response.
:::

---

## POST /auth/verify

Validates the OTP received via WhatsApp. The response shape depends on whether an account already exists for the submitted phone number:

- **New user** — returns a short-lived setup token to complete registration via `POST /auth/setup`.
- **Existing user** — returns an authenticated session with access and refresh tokens.

:::note
No authentication required.
:::

### Request

```http
POST https://auth.eduxal.com/auth/verify
Content-Type: application/json

{
  "phone": "<phone-number>",
  "code": "<otp-code>",
  "device": "My Device",
  "session": null
}
```

### Request parameters

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `phone` | `string` | Yes | E.164 phone number. |
| `code` | `string` | Yes | 6-digit OTP received on WhatsApp. |
| `device` | `string` | Yes | Human-readable label for the device or client. Ignored for new users (no session is created at this step). |
| `session` | `string \| null` | No | Optional session identifier. If accepted, the existing session may be reused instead of creating a new one. |

### Success response — 200 OK (existing user)

Returned when an account already exists for the submitted phone number.

```json
{
  "session": "69ed056664bc5d80849a9322",
  "access_token": "<access-token>",
  "refresh_token": "<refresh-token>",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "phone": "<phone-number>",
    "name": "Jane Doe",
    "level": "Normal",
    "status": "Active",
    "profiled": true,
    "created": "2025-01-15T10:30:00Z"
  }
}
```

| Field | Type | Description |
| --- | --- | --- |
| `session` | `string` | Session identifier. Store this and use it for any session-related requests. |
| `access_token` | `string` | Short-lived bearer token. Valid for **2 days**. |
| `refresh_token` | `string` | Long-lived token used to rotate the token pair. Valid for **52 days**. |
| `user.id` | `string` | Unique account identifier. |
| `user.phone` | `string` | E.164 phone number registered to this account. |
| `user.name` | `string` | Display name. |
| `user.level` | `string` | Account privilege level. |
| `user.status` | `string` | Current account status. |
| `user.profiled` | `boolean` | Whether the account has a completed profile. |
| `user.created` | `string` | ISO 8601 timestamp — when the account was created. |

### Success response — 200 OK (new user)

Returned when no account exists for the submitted phone number. Authentication is not yet complete — you must proceed to `POST /auth/setup`.

```json
{
  "token": "<setup-token>"
}
```

| Field | Type | Description |
| --- | --- | --- |
| `token` | `string` | Short-lived setup token. Valid for **15 minutes**. Pass this to `POST /auth/setup` to complete registration and receive session tokens. |

### Detecting the response variant

:::note
The response does not include a dedicated type field. Detect the variant by inspecting the response shape:

- `token` key present → **new user**; proceed to `POST /auth/setup`.
- `session` + `access_token` keys present → **existing user**; authentication is complete.
:::

### Errors

| Condition | Status | Message |
| --- | --- | --- |
| Submitted OTP is incorrect | `400` | `invalid verification code` |
| `phone` fails E.164 validation | `400` | `invalid phone number...` |
| The account is not permitted to complete this action | `403` | `permission denied` |
| No active verification request found for this phone number | `404` | `verification code not found` |
| Server-side error | `500` | `internal server error` |

:::tip
- New users receive a setup token valid for 15 minutes. Do not delay proceeding to `POST /auth/setup`.
- Always read the `session` field from the existing-user response and store it for use with session management endpoints.
:::

---

## POST /auth/setup

Completes account registration for a newly verified phone number. Requires the **setup token** returned by `POST /auth/verify` for new users. On success, the user account is created and a new authenticated session is opened, returning a full token pair.

:::note
Requires a setup token. Pass it as a Bearer token in the `Authorization` header:
`Authorization: Bearer <setup-token>`
:::

### Request

```http
POST https://auth.eduxal.com/auth/setup
Authorization: Bearer <setup-token>
Content-Type: application/json

{
  "name": "Jane Doe",
  "device": "My Device"
}
```

### Request parameters

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | `string` | Yes | Display name for the new account. |
| `device` | `string` | Yes | Human-readable label for the device or client. |

:::tip
The phone number for the new account is derived from the setup token itself — it does not need to be supplied in the request body.
:::

### Success response — 200 OK

```json
{
  "session": "69ed056664bc5d80849a9322",
  "access_token": "<access-token>",
  "refresh_token": "<refresh-token>",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "phone": "<phone-number>",
    "name": "Jane Doe",
    "level": "Normal",
    "status": "Active",
    "profiled": false,
    "created": "2025-04-26T07:55:00Z"
  }
}
```

| Field | Type | Description |
| --- | --- | --- |
| `session` | `string` | Session identifier for the newly opened session. |
| `access_token` | `string` | Short-lived bearer token. Valid for **2 days**. |
| `refresh_token` | `string` | Long-lived token used to rotate the token pair. Valid for **52 days**. |
| `user.id` | `string` | Unique account identifier. |
| `user.phone` | `string` | E.164 phone number registered to this account. |
| `user.name` | `string` | Display name as provided in the request body. |
| `user.level` | `string` | Account privilege level. |
| `user.status` | `string` | Current account status. |
| `user.profiled` | `boolean` | Always `false` for newly created accounts. |
| `user.created` | `string` | ISO 8601 timestamp — when the account was created. |

### Errors

| Condition | Status | Message |
| --- | --- | --- |
| The provided token is invalid or malformed | `400` | `invalid token` |
| `Authorization` header missing, wrong prefix, or setup token expired (> 15 min) | `401` | `unauthorized` |
| Token cannot be used for this action, or account is not permitted to proceed | `403` | `permission denied` |
| `name` or `device` field is missing from the request body | `422` | `Request validation error` |
| Unexpected server-side error | `500` | `internal server error` |

:::caution
The setup token expires after **15 minutes**. If it has expired, the user must restart the flow from `POST /auth/login`.
:::

---

## GET /auth/refresh

Exchanges a valid refresh token for a fresh access and refresh token pair. No request body is required. Both the access token and the refresh token are rotated on every successful call.

:::note
Requires a refresh token. Pass it as a Bearer token in the `Authorization` header:
`Authorization: Bearer <refresh-token>`
:::

### Request

```http
GET https://auth.eduxal.com/auth/refresh
Authorization: Bearer <refresh-token>
```

### Success response — 200 OK

Returns the same response shape as `POST /auth/setup` — including a fresh `access_token`, `refresh_token`, `session` identifier, and `user` object.

```json
{
  "session": "69ed056664bc5d80849a9322",
  "access_token": "<new-access-token>",
  "refresh_token": "<new-refresh-token>",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "phone": "<phone-number>",
    "name": "Jane Doe",
    "level": "Normal",
    "status": "Active",
    "profiled": true,
    "created": "2025-01-15T10:30:00Z"
  }
}
```

| Field | Type | Description |
| --- | --- | --- |
| `session` | `string` | Session identifier. |
| `access_token` | `string` | Fresh short-lived bearer token. Valid for **2 days**. |
| `refresh_token` | `string` | Fresh long-lived refresh token. Valid for **52 days**. |
| `user` | `object` | Updated user object. See field descriptions in [POST /auth/verify](#post-authverify). |

:::caution
Always replace **both** stored tokens with the new values returned by this endpoint. The previous refresh token is invalidated upon use.
:::

### Errors

| Condition | Status | Message |
| --- | --- | --- |
| The provided token is invalid or malformed | `400` | `invalid token` |
| `Authorization` header missing, wrong prefix, or refresh token expired (> 52 days) | `401` | `unauthorized` |
| Token cannot be used for this action, or the account/session is no longer eligible for refresh | `403` | `permission denied` |
| The associated user account could not be found | `404` | `user not found` |
| Server-side error | `500` | `internal server error` |

:::tip
If a refresh call fails because the token is expired or invalid, the user must sign in again from `POST /auth/login`. There is no way to recover a session from an expired refresh token.
:::