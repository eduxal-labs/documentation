---
title: Authentication Service
description: Complete documentation for the Eduxal Authentication service — flows, tokens, endpoints, errors, and integration guidance.
---

The Authentication service handles all aspects of identity verification and session management on the Eduxal platform. Authentication is phone-based: a one-time passcode (OTP) is delivered via WhatsApp, verified by the client, and exchanged for bearer tokens that protect every subsequent request.

## Pages in this section

| Page | Description |
| --- | --- |
| [Overview](./overview.md) | Service purpose, architecture overview, and core concepts |
| [Authentication Flows](./authentication-flows.md) | Step-by-step flows for registration, login, token refresh, phone change, and account deletion |
| [Token Lifecycle](./token-lifecycle.md) | Access, refresh, and setup token types — their lifetimes, claims, and rotation rules |
| [API Reference](./api.md) | Core auth endpoints: `POST /auth/login`, `POST /auth/verify`, `POST /auth/setup`, `GET /auth/refresh` |
| [User Endpoints](./user-endpoints.md) | `GET /user`, `PATCH /user`, `DELETE /user` — read and manage the authenticated user's account |
| [Session Endpoints](./session-endpoints.md) | `GET /sessions`, `DELETE /sessions/{id}` — list and revoke active sessions |
| [Account Deletion](./account-deletion.md) | Two-step account deletion flow with confirmation |
| [Error Reference](./error-reference.md) | Complete table of error status codes and messages across all endpoints |
| [Integration Guide](./integration-guide.md) | Frontend integration patterns, token storage, and refresh strategies |

## Quick start

Follow these steps to authenticate a user end-to-end:

1. **Send OTP** — call `POST /auth/login` with the user's phone number. An OTP is delivered to their device over WhatsApp.
2. **Verify OTP** — call `POST /auth/verify` with the phone number and the received code.
   - **New user?** The response contains a `token` (setup token). Proceed to step 3.
   - **Existing user?** The response contains `access_token` and `refresh_token`. Jump to step 4.
3. **Complete registration** — call `POST /auth/setup` with the setup token and the user's chosen display name. On success, you receive `access_token` and `refresh_token` for the new account.
4. **Authenticate requests** — attach the `access_token` as a `Bearer` token in the `Authorization` header of every protected request.
5. **Refresh tokens** — before the access token expires, call `GET /auth/refresh` with the `refresh_token` to receive a fresh token pair. Both tokens are rotated on every call.

For detailed flow diagrams see [Authentication Flows](./authentication-flows.md), and for token expiry and rotation rules see [Token Lifecycle](./token-lifecycle.md).