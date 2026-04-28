---
title: Authentication Architecture
description: Architectural overview of the Eduxal Authentication service — flows, token model, and security boundaries.
---

The Authentication service is the single source of truth for identity verification and session management on the Eduxal platform. Every other service relies on tokens it issues to establish trust.

## Purpose

The Authentication service is responsible for:

- Verifying the identity of users via phone-based OTP
- Issuing tokens that grant access to platform services
- Managing sessions across multiple devices
- Providing token refresh and session revocation

No other service issues or validates identities independently. All authenticated requests to any Eduxal service carry a bearer token originally issued here.

## Authentication Model

Eduxal uses **passwordless, phone-based authentication**. No passwords are created, stored, or managed.

Identity is verified through a **6-digit one-time passcode (OTP)** delivered to the user's phone number via **WhatsApp**. The user proves ownership of the phone number by submitting the correct code within its validity window.

This model eliminates password-related attack surfaces (credential stuffing, brute-force, phishing for passwords) and removes the need for password reset flows.

## Token Model

The service issues three distinct token types, each scoped to a specific purpose:

| Token | Purpose | TTL | Scope |
|-------|---------|-----|-------|
| Access token | Authenticated API access across services | 2 days | All authenticated endpoints |
| Refresh token | Session renewal without re-authentication | 52 days | `GET /auth/refresh` only |
| Setup token | Completing new account creation | 15 minutes | `POST /auth/setup` only |

All tokens are **bearer tokens** transmitted in the `Authorization` header as `Bearer <token>`.

### Token scoping

Each token is accepted only at its designated endpoint(s). A setup token cannot be used to call a general API endpoint, and a refresh token cannot be used in place of an access token. This limits the blast radius if any single token is compromised.

### Token rotation

Refresh tokens are **rotated on every use**. Each call to `GET /auth/refresh` invalidates the submitted refresh token and issues a fresh pair of access and refresh tokens. Clients must always store the most recently issued tokens.

## Authentication Flows

### New user flow

A user whose phone number has not been registered follows the setup path:

1. Client sends phone number → `POST /auth/login`
2. Service dispatches a 6-digit OTP to the user via WhatsApp
3. Client submits phone number + OTP → `POST /auth/verify`
4. Service validates the OTP and detects no existing account → returns a **setup token**
5. Client uses the setup token to submit account details → `POST /auth/setup`
6. Service creates the account and returns an **access token** + **refresh token**

The setup token has a 15-minute TTL. If it expires before setup is completed, the user must restart from step 1.

### Returning user flow

A user with an existing account follows the shorter path:

1. Client sends phone number → `POST /auth/login`
2. Service dispatches OTP via WhatsApp
3. Client submits phone number + OTP → `POST /auth/verify`
4. Service validates the OTP and recognises an existing account → returns **access token** + **refresh token**

No setup step is required.

### Token refresh flow

1. Client sends refresh token in `Authorization` header → `GET /auth/refresh`
2. Service validates the refresh token
3. Service invalidates the submitted refresh token and issues a new access token + new refresh token
4. Client stores both new tokens, discarding the old ones

## Session Model

Each successful verification creates a **session**. Sessions are device-independent — the same user can maintain multiple active sessions simultaneously (phone, tablet, web browser, etc.).

Sessions can be:

- **Listed** — the user can retrieve all active sessions
- **Revoked individually** — a specific session can be terminated without affecting others
- **All revoked** — the user can sign out everywhere at once

Revoking a session invalidates its associated refresh token. The corresponding access token will continue to work until it naturally expires (up to 2 days), so downstream services should treat access token expiry as the authoritative session boundary for short-lived resources.

## Endpoint Summary

| Method | Path | Auth required | Purpose |
|--------|------|---------------|---------|
| `POST` | `/auth/login` | None | Initiate OTP dispatch |
| `POST` | `/auth/verify` | None | Submit OTP, receive token |
| `POST` | `/auth/setup` | Setup token | Complete new account creation |
| `GET` | `/auth/refresh` | Refresh token | Rotate tokens |

Additional user and session management endpoints are documented in the [Services → Authentication](/services/authentication) section.

## Security Notes

The following properties hold by design:

- **Tokens are credentials.** Treat access and refresh tokens with the same care as passwords. Do not log them, do not expose them in URLs, and store them in secure storage.
- **Refresh tokens are single-use.** Reusing a refresh token (e.g. due to a race condition or replay attack) will result in a rejection. If a previously valid refresh token is rejected unexpectedly, treat this as a potential session compromise and prompt the user to re-authenticate.
- **OTP codes are single-use and time-limited.** A code cannot be reused after successful verification or after it expires.
- **Account deletion requires OTP confirmation.** To prevent accidental or unauthorised account deletion, the user must complete an OTP challenge before deletion is processed.
- **No secrets are stored in client-accessible locations.** The service does not return OTP codes or internal identifiers that could be used to escalate privileges.

## Diagrams

Architecture diagrams for the authentication service will be added to `src/content/docs/architecture/diagrams/`. Editable draw.io sources will live in `source/drawio/`.

Planned diagrams:

- **Auth flow diagram** — full sequence for new user and returning user paths, including token issuance branch
- **Token lifecycle diagram** — shows TTLs, rotation events, and expiry states
- **Trust boundary diagram** — shows the auth service as the trust anchor relative to other services and clients