---
title: Delete an Account
description: Step-by-step guide for implementing the account deletion flow using the Eduxal Authentication service.
---

This guide walks through implementing account deletion for an authenticated user. The deletion flow is a two-step process: the user initiates it (which triggers an OTP to their current phone number via WhatsApp), then confirms with the OTP. The account is not deleted until confirmation succeeds.

:::danger
Account deletion is **permanent and irreversible**. Once the confirmation step succeeds, the account and all associated data are permanently removed. There is no recovery path.
:::

## Prerequisites

- The user must be authenticated with a valid access token.
- The user must have access to their currently registered phone number to receive the WhatsApp confirmation code.

---

## Step 1: DELETE /user

Initiate the deletion request. The service sends a 6-digit OTP to the user's **current** phone number via WhatsApp. No request body is needed.

```http
DELETE https://auth.eduxal.com/user
Authorization: Bearer <access-token>
```

**Success response (200 OK):**

```json
{
  "phone":   "+12025551234",
  "created": "2025-04-26T09:00:00Z",
  "ttl":     "2025-04-26T09:15:00Z"
}
```

The OTP code is not included in the response — it is delivered to the user's current phone via WhatsApp.

**Key errors:**

| Status | Message | Cause | Recommended action |
|--------|---------|-------|--------------------|
| 401 | `unauthorized` | Token missing, wrong prefix, or expired | Refresh the access token and retry |
| 403 | `permission denied` | Token is the wrong type | Check that you are sending an access token, not a refresh or setup token |
| 404 | `user not found` | User record does not exist | Clear local tokens and redirect to login |
| 429 | `too many requests, Please slow down` | A code was already sent within the last 60 seconds | Show a cooldown timer; offer to retry after 60 seconds |
| 500 | `internal server error` | Unexpected server error | Show a generic error and allow the user to try again |

---

## Step 2: PATCH /user/confirm-delete

Submit the user's current phone number and the OTP received on that number. On success, the account is permanently deleted and the response body is `null`.

```http
PATCH https://auth.eduxal.com/user/confirm-delete
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "phone": "+12025551234",
  "code":  "123456"
}
```

| Field   | Required | Description                                                      |
|---------|----------|------------------------------------------------------------------|
| `phone` | Yes      | The user's current phone number — the one that received the OTP |
| `code`  | Yes      | 6-digit OTP sent by Step 1                                       |

**Success response (200 OK):** `null`

The account is now permanently deleted.

**Key errors:**

| Status | Message | Cause | Recommended action |
|--------|---------|-------|--------------------|
| 400 | `invalid verification code` | OTP does not match or has expired | Show "Invalid code." and let the user retry, or restart from Step 1 |
| 401 | `unauthorized` | Token missing, wrong prefix, or expired | The session cannot be recovered — redirect to login |
| 403 | `permission denied` | Token is wrong type, or the verification request does not belong to this user | Show a generic error |
| 404 | `verification code not found` | OTP expired or no active deletion request found | Show "Your code has expired." and offer to restart from Step 1 |
| 500 | `internal server error` | Unexpected server error | Show a generic error and allow the user to try again |

---

## After Successful Deletion

When the confirmation step returns `null`, the account is deleted. The client must immediately:

1. **Clear all stored tokens** — both the access token and the refresh token.
2. **Clear any locally stored user data** — profile information, preferences, and cached data.
3. **Redirect to the login or onboarding screen** — the session is completely terminated.
4. **Treat all further requests as unauthenticated** — do not attempt to use the old tokens.

Failing to clear tokens does not cause a security issue (they are now invalid server-side), but it can produce confusing UI state if your app does not handle the subsequent `401` responses that those tokens will trigger.

---

## Retry Behavior

If the OTP expires before the user confirms (i.e., `PATCH /user/confirm-delete` returns `404 verification code not found`), repeat from Step 1 — call `DELETE /user` again to request a new code. A 60-second cooldown applies between code requests for the same account.

---

## UX Guidance

- **Always show a confirmation dialog** before initiating the deletion request. Make clear that the action is permanent and cannot be undone before sending any request to the server.
- **Label the OTP step clearly.** Ensure the UI communicates that the code is specifically for confirming account deletion, not a generic verification code. For example: *"Enter the confirmation code sent to your WhatsApp to permanently delete your account."*
- **Consider a final acknowledgment checkbox** (e.g., *"I understand this action is permanent and cannot be undone"*) before enabling the confirm button.
- **Do not pre-fill the phone number field** in the confirmation step — require the user to enter it manually to reduce the risk of accidental deletion.

---

## What's Next

- For the full API reference, see [Authentication Flows](/services/authentication/authentication-flows) and [User Endpoints](/services/authentication/user-endpoints).
- For error handling patterns, see [Handle Auth Errors](./handle-auth-errors.md).