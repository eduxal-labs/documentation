---
title: User Endpoints
description: Documentation for all user account endpoints in the Eduxal Authentication service.
---

This page documents the user account endpoints. All endpoints on this page require a valid **access token** passed as a Bearer token in the `Authorization` header.

---

## GET /user

Returns the full profile of the currently authenticated user.

> 🔑 **Requires access token**

### Request

```http
GET https://auth.eduxal.com/user
Authorization: Bearer <access-token>
```

### Success Response — 200 OK

```json
{
  "id":       "507f1f77bcf86cd799439011",
  "phone":    "+1234567890",
  "name":     "Jane Smith",
  "level":    "Normal",
  "status":   "Active",
  "profiled": true,
  "created":  "2025-01-15T10:30:00Z"
}
```

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique identifier for the user. |
| `phone` | `string` | Phone number associated with the account (E.164 format). |
| `name` | `string` | Display name of the user. |
| `level` | `string` | Account level (e.g., `Normal`). |
| `status` | `string` | Account status (e.g., `Active`, `Blocked`). |
| `profiled` | `boolean` | Whether the user has completed their profile setup. |
| `created` | `string` | ISO 8601 timestamp of when the account was created. |

> ⚠️ Always inspect the returned `status` field in your application logic before enabling privileged user actions.

### Error Responses

| Status | Message | Condition |
|---|---|---|
| `401` | `unauthorized` | `Authorization` header is missing, uses the wrong prefix, or the access token is expired. |
| `403` | `permission denied` | The provided token is a refresh token or setup token, not an access token. |
| `404` | `user not found` | The user record no longer exists (e.g., account was deleted after the token was issued). |
| `500` | `internal server error` | An unexpected server-side error occurred. |

---

## PATCH /user/rename

Updates the authenticated user's display name and returns the full updated user record. There is no need to call `GET /user` afterwards.

> 🔑 **Requires access token**

### Request

```http
PATCH https://auth.eduxal.com/user/rename
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "name": "Jane Doe"
}
```

### Request Body Parameters

| Field | Type | Required | Description |
|---|---|---|---|
| `name` | `string` | ✅ Yes | The new display name for the user. |

### Success Response — 200 OK

Returns the full updated `User` object (same shape as `GET /user`) with `name` reflecting the new value.

### Error Responses

| Status | Message | Condition |
|---|---|---|
| `401` | `unauthorized` | `Authorization` header is missing, uses the wrong prefix, or the access token is expired. |
| `403` | `permission denied` | The provided token is a refresh token or setup token, not an access token. |
| `415` | *(request validation error)* | `Content-Type` is not `application/json`. |
| `422` | *(request validation error)* | The `name` field is missing or is not a JSON string. |
| `500` | `internal server error` | An unexpected server-side error occurred. |

> **Note:** Validate display names on the client side before submission to avoid unnecessary requests.

---

## POST /user/change-phone

Initiates a phone number change by sending a 6-digit OTP to the **new** phone number via WhatsApp. The phone number is not updated until the change is confirmed with `PATCH /user/confirm-change-phone`.

> 🔑 **Requires access token**

### Request

```http
POST https://auth.eduxal.com/user/change-phone
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "+1987654321"
}
```

### Request Body Parameters

| Field | Type | Required | Description |
|---|---|---|---|
| `phone` | `string` | ✅ Yes | The new phone number to associate with the account (E.164 format, e.g., `+1234567890`). |

### Success Response — 200 OK

Returns an OTP record confirming the verification code was dispatched:

```json
{
  "phone":   "+1987654321",
  "created": "2025-04-26T07:30:00Z",
  "ttl":     "2025-04-26T07:45:00Z"
}
```

| Field | Type | Description |
|---|---|---|
| `phone` | `string` | The new phone number the OTP was sent to. |
| `created` | `string` | ISO 8601 timestamp of when the OTP was generated. |
| `ttl` | `string` | ISO 8601 timestamp of when the OTP expires. |

> ⚠️ The OTP code itself is **never** included in the response. It is delivered exclusively over WhatsApp.

### Error Responses

| Status | Message | Condition |
|---|---|---|
| `400` | `nothing new to update` | The submitted phone number is the same as the user's current phone number. |
| `400` | `invalid phone number. Make sure to include country code` | The submitted phone number fails E.164 validation. |
| `401` | `unauthorized` | `Authorization` header is missing, uses the wrong prefix, or the access token is expired. |
| `403` | `permission denied` | The provided token is the wrong type. |
| `404` | `user not found` | The user record does not exist. |
| `409` | `record already exists` | Another user account is already using this phone number. |
| `429` | `too many requests, Please slow down` | An OTP was already sent to this phone number within the past 60 seconds. |
| `500` | `internal server error` | An unexpected server-side error occurred. |

> **Notes:**
> - Repeated requests for the same target phone number may be temporarily limited (60-second cooldown).
> - Complete confirmation promptly after receiving the OTP, as it expires.

---

## PATCH /user/confirm-change-phone

Validates the OTP sent to the new phone number and commits the phone number change to the user's record.

> 🔑 **Requires access token**

### Request

```http
PATCH https://auth.eduxal.com/user/confirm-change-phone
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "+1987654321",
  "code":  "861877"
}
```

### Request Body Parameters

| Field | Type | Required | Description |
|---|---|---|---|
| `phone` | `string` | ✅ Yes | The new phone number submitted to `POST /user/change-phone`. Must match exactly. |
| `code` | `string` | ✅ Yes | The 6-digit OTP received on WhatsApp. |

### Success Response — 200 OK

Returns the full updated `User` object (same shape as `GET /user`) with `phone` reflecting the new number.

### Error Responses

| Status | Message | Condition |
|---|---|---|
| `400` | `invalid verification code` | The submitted OTP does not match the stored code. |
| `401` | `unauthorized` | `Authorization` header is missing, uses the wrong prefix, or the access token is expired. |
| `403` | `permission denied` | The provided token is the wrong type. |
| `404` | `verification code not found` | No active verification request was found for this phone number. The OTP may have expired — re-initiate with `POST /user/change-phone`. |
| `404` | `user not found` | The user record was deleted between the two calls. |
| `409` | `record already exists` | Another user account already uses this phone number. |
| `500` | `internal server error` | An unexpected server-side error occurred. |

> **Notes:**
> - The user identity is derived from the access token — do not pass the user ID separately.
> - Submit the same phone number that was provided to `POST /user/change-phone`.

---

## DELETE /user

Starts the account deletion flow by sending a 6-digit OTP to the authenticated user's **current** phone number via WhatsApp. The account is **not deleted** until the code is confirmed with `PATCH /user/confirm-delete`.

> 🔑 **Requires access token**

### Request

```http
DELETE https://auth.eduxal.com/user
Authorization: Bearer <access-token>
```

### Success Response — 200 OK

Returns an OTP record confirming the verification code was dispatched:

```json
{
  "phone":   "+1234567890",
  "created": "2025-04-26T07:30:00Z",
  "ttl":     "2025-04-26T07:45:00Z"
}
```

| Field | Type | Description |
|---|---|---|
| `phone` | `string` | The phone number the deletion OTP was sent to (the user's current phone). |
| `created` | `string` | ISO 8601 timestamp of when the OTP was generated. |
| `ttl` | `string` | ISO 8601 timestamp of when the OTP expires. |

> ⚠️ The OTP code itself is **never** included in the response. It is delivered exclusively over WhatsApp.

### Error Responses

| Status | Message | Condition |
|---|---|---|
| `401` | `unauthorized` | `Authorization` header is missing, uses the wrong prefix, or the access token is expired. |
| `403` | `permission denied` | The provided token is the wrong type. |
| `404` | `user not found` | The user record does not exist. |
| `429` | `too many requests, Please slow down` | A deletion verification code was already sent within the past 60 seconds. |
| `500` | `internal server error` | An unexpected server-side error occurred. |

> **Notes:**
> - The OTP is sent to the user's current (existing) phone number, not a new one.
> - Repeated requests are rate-limited to one per 60-second window.
> - Complete confirmation promptly after receiving the OTP.

See [Account Deletion](/services/authentication/account-deletion) for a full description of the two-step deletion flow.

---

## PATCH /user/confirm-delete

Confirms account deletion using the OTP sent by `DELETE /user`. On success, the user account is **permanently and immediately deleted**.

> 🔑 **Requires access token**

### Request

```http
PATCH https://auth.eduxal.com/user/confirm-delete
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "+1234567890",
  "code":  "861877"
}
```

### Request Body Parameters

| Field | Type | Required | Description |
|---|---|---|---|
| `phone` | `string` | ✅ Yes | The user's current phone number — the same number that received the deletion OTP. |
| `code` | `string` | ✅ Yes | The 6-digit OTP received on WhatsApp. |

### Success Response — 200 OK

```json
null
```

A `null` body confirms the account has been permanently deleted.

### Error Responses

| Status | Message | Condition |
|---|---|---|
| `400` | `invalid verification code` | The OTP does not match the stored code, is expired, or is not valid for this deletion request. |
| `401` | `unauthorized` | `Authorization` header is missing, uses the wrong prefix, or the access token is expired. |
| `403` | `permission denied` | The token is the wrong type, or the verification request does not belong to the authenticated user. |
| `404` | `verification code not found` | No active verification request was found for this phone number. Re-initiate with `DELETE /user`. |
| `500` | `internal server error` | An unexpected server-side error occurred. |

> **Notes:**
> - On success, the account is deleted immediately. Clear all locally stored tokens and credentials and treat the user as signed out.
> - If the OTP is expired or incorrect, re-initiate deletion by calling `DELETE /user` again.

See [Account Deletion](/services/authentication/account-deletion) for the full flow and client guidance.