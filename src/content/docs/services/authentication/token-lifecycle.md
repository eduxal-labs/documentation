---
title: Token Lifecycle
description: Documentation of token types, TTLs, and usage in the Eduxal Authentication service.
---

The Eduxal Authentication service uses three distinct bearer token types. Each token type has a specific purpose, a defined lifetime, and is only accepted on a specific set of endpoints. Presenting the wrong token type to an endpoint is treated as an authorization error.

All tokens are presented in the `Authorization` header using the Bearer scheme:

```https://auth.eduxal.com
Authorization: Bearer <token>
```

---

## Access Token

| Property  | Value                       |
|-----------|-----------------------------|
| Purpose   | Authenticated API access    |
| TTL       | 2 days                      |
| Subject   | Authenticated user          |
| Valid on  | All authenticated endpoints |

The access token is the primary credential for interacting with the API on behalf of a user. It must be included on every request to a protected endpoint, with the exception of `GET /auth/refresh` (which requires a refresh token instead).

Access tokens are issued:
- By `POST /auth/verify` when the phone number belongs to an existing user.
- By `POST /auth/setup` when a new user completes registration.
- By `GET /auth/refresh` when a valid refresh token is exchanged for a new token pair.

Because the access token has a 2-day TTL, clients should proactively refresh it before it expires to avoid disrupting the user experience.

---

## Refresh Token

| Property  | Value                              |
|-----------|------------------------------------|
| Purpose   | Session renewal                    |
| TTL       | 52 days                            |
| Subject   | Authenticated user                 |
| Valid on  | `GET /auth/refresh` **only**       |

The refresh token is a long-lived credential used exclusively to obtain a new access token and refresh token pair. It is not accepted on any other endpoint — presenting it where an access token is expected will result in a `403 permission denied` error.

Refresh tokens are issued alongside access tokens at the end of the login flow (`POST /auth/verify` for existing users, `POST /auth/setup` for new users) and by `GET /auth/refresh` itself.

Each call to `GET /auth/refresh` rotates both tokens — the old refresh token is invalidated and new values for both `access_token` and `refresh_token` are returned. Clients must always replace their stored tokens with the newly issued values.

If the refresh token expires (after 52 days) or is otherwise rejected, the user must sign in again from the beginning of the login flow.

---

## Setup Token

| Property  | Value                         |
|-----------|-------------------------------|
| Purpose   | Account setup after verification |
| TTL       | 15 minutes                    |
| Subject   | Verified phone number         |
| Valid on  | `POST /auth/setup` **only**   |

The setup token is a short-lived, single-use credential issued by `POST /auth/verify` when the verified phone number does not belong to an existing account. It authorises the caller to complete registration via `POST /auth/setup`.

The setup token encodes the verified phone number — no phone field is needed in the `POST /auth/setup` request body. The server derives the phone from the token itself.

Because the setup token expires after 15 minutes, the client must prompt the user to complete the registration form and submit it promptly. If the token expires before `POST /auth/setup` is called, the user must restart the login flow from `POST /auth/login`.

---

## Using Tokens

### Presenting a token

Include the token in the `Authorization` header of every authenticated request:

```https://auth.eduxal.com
Authorization: Bearer <access-token>
```

Replace `<access-token>` with the appropriate token type for the endpoint being called:

| Endpoint                         | Required token type |
|----------------------------------|---------------------|
| All authenticated endpoints      | Access token        |
| `GET /auth/refresh`              | Refresh token       |
| `POST /auth/setup`               | Setup token         |

### Token storage guidance

- Store the access token and refresh token securely on the client after login or registration.
- Always overwrite previously stored tokens when a new pair is received from `GET /auth/refresh`.
- Discard all stored tokens immediately when a session is revoked or the account is deleted.
- Never log or expose raw token values.

### Proactive refresh

Because the access token expires after 2 days, clients should track when the token was issued and call `GET /auth/refresh` before it expires — for example, when the token has less than a few hours remaining, or when an authenticated request returns `401 unauthorized`.

After a successful refresh, replace both the access token and the refresh token in storage with the new values returned in the response.

---

## Token Errors

These errors are returned by any endpoint that requires a token, before any endpoint-specific logic runs. They apply to all three token types.

| Condition                                                        | Status | Message             |
|------------------------------------------------------------------|--------|---------------------|
| `Authorization` header is missing or cannot be read             | 401    | `unauthorized`      |
| Header is present but does not begin with `Bearer `             | 401    | `unauthorized`      |
| Token is invalid or malformed                                   | 400    | `invalid token`     |
| Token has expired                                               | 401    | `unauthorized`      |
| Token is the wrong type for the endpoint (e.g., refresh token presented to a non-refresh endpoint) | 403 | `permission denied` |

### When to re-authenticate

Prompt the user to sign in again (restart from `POST /auth/login`) when:

- `GET /auth/refresh` returns `401 unauthorized` — the refresh token has expired.
- `GET /auth/refresh` returns `403 permission denied` — the session is no longer eligible for renewal.
- `GET /auth/refresh` returns `404 user not found` — the user account no longer exists.

In all other token error cases, check that the correct token type is being used for the endpoint and that the stored token values have not been corrupted.