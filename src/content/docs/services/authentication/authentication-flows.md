---
title: Authentication Flows
description: Step-by-step documentation of all authentication flows in the Eduxal platform.
---

This page documents the end-to-end flows for authentication and account management operations on the Eduxal platform. Each flow describes the sequence of API calls required, the data exchanged at each step, and guidance for handling the response on the client side.

---

## New User Registration

Use this flow when a phone number has no existing account. The flow spans three requests.

### Steps

1. **Send OTP** — `POST /auth/login` with the user's phone number. An OTP is sent to the phone via WhatsApp.
2. **Verify OTP** — `POST /auth/verify` with the phone number, the OTP, and a device label. Because no account exists, the server returns a short-lived **setup token**.
3. **Complete Registration** — `POST /auth/setup` with the setup token in the `Authorization` header and the user's display name. The server creates the account and returns a full session with an access token and refresh token.

### Step 1 — POST /auth/login

**Authentication:** None required.

**Request**

```https://auth.eduxal.com/auth/login
POST https://auth.eduxal.com/auth/login
Content-Type: application/json

{
  "phone": "<phone-number>"
}
```

**Request parameters**

| Field   | Type     | Required | Validation                                    |
|---------|----------|----------|-----------------------------------------------|
| `phone` | `string` | Yes      | E.164 format — must start with `+`.           |

**Success response — 200 OK**

| Field     | Type     | Description                        |
|-----------|----------|------------------------------------|
| `phone`   | `string` | The phone number the OTP was sent to. |
| `created` | `string` | ISO 8601 timestamp when the OTP was generated. |
| `ttl`     | `string` | ISO 8601 timestamp when the OTP expires. |

**Key error cases**

| Status | Message                              | Cause                                                         |
|--------|--------------------------------------|---------------------------------------------------------------|
| 422    | Request validation error             | `phone` is missing or fails E.164 validation.                 |
| 429    | `too many requests, Please slow down` | An OTP was already sent to this number within the last 60 seconds. |
| 500    | `internal server error`              | A downstream delivery error occurred.                         |

> **Note:** The OTP code is never present in the response. It is delivered exclusively over WhatsApp.

---

### Step 2 — POST /auth/verify

**Authentication:** None required.

**Request**

```https://auth.eduxal.com/auth/verify
POST https://auth.eduxal.com/auth/verify
Content-Type: application/json

{
  "phone":  "<phone-number>",
  "code":   "<6-digit-otp>",
  "device": "<device-label>"
}
```

**Request parameters**

| Field    | Type            | Required | Description                                                                 |
|----------|-----------------|----------|-----------------------------------------------------------------------------|
| `phone`  | `string`        | Yes      | E.164 phone number.                                                         |
| `code`   | `string`        | Yes      | 6-digit OTP received on WhatsApp.                                           |
| `device` | `string`        | Yes      | Human-readable device label (e.g., `"My iPhone"`).                         |
| `session`| `string\|null`  | No       | Optional session identifier. If accepted, the existing session may be reused. |

**Success response — 200 OK (new user)**

Because no account exists for the phone number, the server returns a setup token only:

| Field   | Type     | Description                                         |
|---------|----------|-----------------------------------------------------|
| `token` | `string` | Short-lived setup token. Valid for **15 minutes**. |

**Frontend handling:** Detect the new-user branch by checking for the presence of the `token` key. Proceed to Step 3.

**Key error cases**

| Status | Message                        | Cause                                                                    |
|--------|--------------------------------|--------------------------------------------------------------------------|
| 400    | `invalid verification code`    | The submitted OTP is incorrect.                                          |
| 403    | `permission denied`            | The account is not permitted to complete this action.                    |
| 404    | `verification code not found`  | No active verification request exists for this phone number.             |

---

### Step 3 — POST /auth/setup

**Authentication:** Requires the **setup token** from Step 2, presented as a Bearer token.

**Request**

```https://auth.eduxal.com/auth/setup
POST https://auth.eduxal.com/auth/setup
Authorization: Bearer <setup-token>
Content-Type: application/json

{
  "name":   "<display-name>",
  "device": "<device-label>"
}
```

**Request parameters**

| Field    | Type     | Required | Description                          |
|----------|----------|----------|--------------------------------------|
| `name`   | `string` | Yes      | User's display name.                 |
| `device` | `string` | Yes      | Human-readable device label.         |

**Success response — 200 OK**

| Field           | Type     | Description                                              |
|-----------------|----------|----------------------------------------------------------|
| `session`       | `string` | Session identifier.                                     |
| `access_token`  | `string` | Access token. Valid for **2 days**.                     |
| `refresh_token` | `string` | Refresh token. Valid for **52 days**.                   |
| `user`          | `object` | The newly created user record (`id`, `phone`, `name`, `level`, `status`, `profiled`, `created`). |

**Key error cases**

| Status | Message                  | Cause                                                                   |
|--------|--------------------------|-------------------------------------------------------------------------|
| 401    | `unauthorized`           | Authorization header missing, wrong prefix, or setup token is expired. |
| 403    | `permission denied`      | Token cannot be used for this action.                                   |
| 422    | Request validation error | `name` or `device` is missing from the request body.                   |

**Frontend handling:** Store the `access_token`, `refresh_token`, and `session` values. The `user.profiled` field will always be `false` for newly created accounts.

---

## Returning User Login

Use this flow when a phone number already has an associated account. The flow spans two requests.

### Steps

1. **Send OTP** — `POST /auth/login` with the user's phone number.
2. **Verify OTP** — `POST /auth/verify` with the phone number, the OTP, and a device label. Because an account exists, the server returns a full session directly.

### Step 1 — POST /auth/login

Identical to Step 1 of the New User Registration flow. See above for the request format, parameters, and error cases.

---

### Step 2 — POST /auth/verify

**Authentication:** None required.

**Request**

Same format as the New User Registration step. See the request parameters table above.

**Success response — 200 OK (existing user)**

| Field           | Type     | Description                                              |
|-----------------|----------|----------------------------------------------------------|
| `session`       | `string` | Session identifier.                                     |
| `access_token`  | `string` | Access token. Valid for **2 days**.                     |
| `refresh_token` | `string` | Refresh token. Valid for **52 days**.                   |
| `user`          | `object` | Existing user record (`id`, `phone`, `name`, `level`, `status`, `profiled`, `created`). |

**Frontend handling:** Detect the returning-user branch by checking for the presence of the `session` and `access_token` keys. Store the `access_token`, `refresh_token`, and `session` values. No further steps are required.

> **Tip:** The verify response does not include a type discriminator field. Use the response shape to branch:
> - `token` key present → new user, proceed to setup.
> - `session` + `access_token` keys present → existing user, login complete.

**Key error cases**

| Status | Message                        | Cause                                                        |
|--------|--------------------------------|--------------------------------------------------------------|
| 400    | `invalid verification code`    | The submitted OTP is incorrect.                              |
| 403    | `permission denied`            | The account is not permitted to complete this action.        |
| 404    | `verification code not found`  | No active verification request exists for this phone number. |

---

## Token Refresh

Use this flow to obtain a fresh token pair when the current access token is nearing expiry or has expired. A single request is required.

### Step 1 — GET /auth/refresh

**Authentication:** Requires the **refresh token** presented as a Bearer token.

**Request**

```https://auth.eduxal.com/auth/refresh
GET https://auth.eduxal.com/auth/refresh
Authorization: Bearer <refresh-token>
```

No request body is needed.

**Success response — 200 OK**

Returns the same shape as the `POST /auth/setup` response:

| Field           | Type     | Description                                        |
|-----------------|----------|----------------------------------------------------|
| `session`       | `string` | Session identifier.                               |
| `access_token`  | `string` | Fresh access token. Valid for **2 days**.         |
| `refresh_token` | `string` | Fresh refresh token. Valid for **52 days**.       |
| `user`          | `object` | Current user record.                              |

**Key error cases**

| Status | Message                 | Cause                                                                        |
|--------|-------------------------|------------------------------------------------------------------------------|
| 400    | `invalid token`         | The token is invalid or malformed.                                           |
| 401    | `unauthorized`          | Authorization header missing, wrong prefix, or refresh token is expired.    |
| 403    | `permission denied`     | Token cannot be used for this action, or the session is no longer eligible. |
| 404    | `user not found`        | The associated user account could not be found.                              |

**Frontend handling:** Always replace both the stored `access_token` and `refresh_token` with the new values returned by this endpoint. If the refresh request fails with `401` or `403`, the session cannot be recovered — prompt the user to sign in again.

---

## Phone Number Change

Use this flow when an authenticated user wants to update their phone number. The change is a two-step process: the user initiates it, receives an OTP on the *new* number, then confirms with the OTP. The change is not committed until confirmation succeeds.

### Steps

1. **Initiate change** — `POST /user/change-phone` with the new phone number. An OTP is sent to the new number via WhatsApp.
2. **Confirm change** — `PATCH /user/confirm-change-phone` with the new phone number and the OTP. The phone number is updated.

### Step 1 — POST /user/change-phone

**Authentication:** Requires an **access token**.

**Request**

```https://auth.eduxal.com/user/change-phone
POST https://auth.eduxal.com/user/change-phone
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "<new-phone-number>"
}
```

**Request parameters**

| Field   | Type     | Required | Validation                                    |
|---------|----------|----------|-----------------------------------------------|
| `phone` | `string` | Yes      | New phone number in E.164 format.             |

**Success response — 200 OK**

Returns the same shape as `POST /auth/login` (`phone`, `created`, `ttl`). The OTP code is not included.

**Key error cases**

| Status | Message                              | Cause                                                           |
|--------|--------------------------------------|-----------------------------------------------------------------|
| 400    | `nothing new to update`              | The submitted phone is the same as the user's current phone.    |
| 400    | `invalid phone number...`            | Phone fails E.164 validation.                                   |
| 401    | `unauthorized`                       | Header missing, wrong prefix, or token expired.                 |
| 403    | `permission denied`                  | Token is the wrong type.                                        |
| 404    | `user not found`                     | User record does not exist.                                     |
| 409    | `record already exists`              | Another account already uses this phone number.                 |
| 429    | `too many requests, Please slow down` | OTP already sent to this target phone within the past 60 seconds. |

---

### Step 2 — PATCH /user/confirm-change-phone

**Authentication:** Requires an **access token**.

**Request**

```https://auth.eduxal.com/user/confirm-change-phone
PATCH https://auth.eduxal.com/user/confirm-change-phone
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "<new-phone-number>",
  "code":  "<6-digit-otp>"
}
```

**Request parameters**

| Field   | Type     | Required | Description                                   |
|---------|----------|----------|-----------------------------------------------|
| `phone` | `string` | Yes      | The new phone number submitted in Step 1.     |
| `code`  | `string` | Yes      | 6-digit OTP sent to the new number.           |

**Success response — 200 OK**

Returns the full updated user object with `phone` reflecting the new number.

**Key error cases**

| Status | Message                        | Cause                                                          |
|--------|--------------------------------|----------------------------------------------------------------|
| 400    | `invalid verification code`    | OTP does not match the stored code.                           |
| 401    | `unauthorized`                 | Header missing, wrong prefix, or token expired.               |
| 403    | `permission denied`            | Token is the wrong type.                                      |
| 404    | `verification code not found`  | No active verification request found for this phone number.   |
| 404    | `user not found`               | User record was deleted between the two calls.                |
| 409    | `record already exists`        | Another account already uses this phone number.               |

**Frontend handling:** On success, update the locally stored user object with the new phone number. Existing tokens remain valid — no re-authentication is required.

---

## Account Deletion

Use this flow when an authenticated user wants to permanently delete their account. The deletion is a two-step process: the user initiates it and receives an OTP on their current phone, then confirms with the OTP. The account is not deleted until confirmation succeeds.

### Steps

1. **Initiate deletion** — `DELETE /user` with the access token. An OTP is sent to the user's current phone number via WhatsApp.
2. **Confirm deletion** — `PATCH /user/confirm-delete` with the current phone number and the OTP. The account is permanently deleted.

### Step 1 — DELETE /user

**Authentication:** Requires an **access token**.

**Request**

```https://auth.eduxal.com/user
DELETE https://auth.eduxal.com/user
Authorization: Bearer <access-token>
```

No request body is needed.

**Success response — 200 OK**

Returns the same shape as `POST /auth/login` (`phone`, `created`, `ttl`). The OTP code is not included.

**Key error cases**

| Status | Message                              | Cause                                                                 |
|--------|--------------------------------------|-----------------------------------------------------------------------|
| 401    | `unauthorized`                       | Header missing, wrong prefix, or token expired.                      |
| 403    | `permission denied`                  | Token is the wrong type.                                              |
| 404    | `user not found`                     | User record does not exist.                                           |
| 429    | `too many requests, Please slow down` | A deletion verification code was already sent within the past 60 seconds. |

---

### Step 2 — PATCH /user/confirm-delete

**Authentication:** Requires an **access token**.

**Request**

```https://auth.eduxal.com/user/confirm-delete
PATCH https://auth.eduxal.com/user/confirm-delete
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "<current-phone-number>",
  "code":  "<6-digit-otp>"
}
```

**Request parameters**

| Field   | Type     | Required | Description                                          |
|---------|----------|----------|------------------------------------------------------|
| `phone` | `string` | Yes      | The user's current phone number (which received the OTP). |
| `code`  | `string` | Yes      | 6-digit OTP sent to the current phone number.        |

**Success response — 200 OK**

Returns `null`. The account is now permanently deleted.

**Key error cases**

| Status | Message                        | Cause                                                                           |
|--------|--------------------------------|---------------------------------------------------------------------------------|
| 400    | `invalid verification code`    | OTP does not match, is expired, or is not valid for this deletion request.     |
| 401    | `unauthorized`                 | Header missing, wrong prefix, or token expired.                                |
| 403    | `permission denied`            | Token is the wrong type, or the verification request does not belong to this user. |
| 404    | `verification code not found`  | No active verification request found for this phone number.                    |

**Frontend handling:** On success (`null` response), immediately clear all locally stored tokens and session data and redirect the user out of the authenticated experience. The account is deleted permanently and cannot be recovered.