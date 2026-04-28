---
title: System Overview
description: High-level overview of the Eduxal platform architecture, service boundaries, and client interaction model.
---

Eduxal is a multi-service web and mobile platform. Backend services expose HTTP APIs consumed by browser-based web clients, native mobile apps (iOS/Android), and — in the future — IoT/device clients communicating over MQTT/AWS IoT. Each service is independently deployable and versioned.

## Client Types

| Client | Transport | Notes |
|--------|-----------|-------|
| Web (browser) | HTTPS | React/Next.js or similar SPA; stores tokens in memory or secure storage |
| Mobile (iOS/Android) | HTTPS | Native apps; tokens stored in secure device keychain |
| IoT/device | MQTT (planned) | Embedded or edge devices; lightweight pub/sub messaging via AWS IoT Core |

Web and mobile clients are the primary consumers today. IoT client support is on the roadmap and will be layered on top of the existing authentication model once the device identity and provisioning service is implemented.

## Service Boundaries

Services are independently deployable units with clearly defined HTTP API boundaries. No service shares a database with another. Inter-service communication, where required, will happen over internal HTTP calls or message queues — not via shared state.

**Currently documented services:**

- **Authentication** (`auth.eduxal.com`) — identity verification, session management, token issuance

**Planned services (not yet documented):**

- User management — profile data, preferences, roles
- Notifications — push, email, and in-app delivery
- Payments — billing, subscriptions, invoicing
- IoT/device services — device registration, telemetry ingestion, command dispatch

Each service owns its own domain entirely. When a new service is added to this documentation, it will receive its own section under **Services** in the sidebar.

## Authentication Model

All services rely on the Authentication service (`auth.eduxal.com`) as the single trust anchor for identity. Clients authenticate once through the auth service and receive bearer tokens. Those tokens are then presented to all other services as proof of identity.

No other service performs its own login or session management. A service that needs to verify a caller's identity validates the bearer token issued by the Authentication service.

The authentication flow at a glance:

1. Client sends phone number → Authentication service sends OTP via WhatsApp
2. Client submits OTP → Authentication service validates and issues tokens
3. Client includes `Authorization: Bearer <access_token>` on all subsequent requests to any service

See [Authentication Architecture](/architecture/authentication) for a detailed breakdown of the token model and flows.

## Trust Boundaries

All clients are considered **untrusted** by default. Every inbound request to any service must carry a valid bearer token (except the authentication endpoints themselves, which are publicly reachable to initiate the login flow).

The Authentication service is the **trust anchor** for the platform. It is the only service authorized to issue tokens. All other services must validate tokens against it before granting access to protected resources.

Key trust principles:

- Tokens are short-lived and must be refreshed proactively
- Refresh tokens are rotated on every use — possession of an old refresh token grants no access
- No service stores passwords — the authentication model is entirely passwordless
- Account-sensitive operations (e.g. deletion) require fresh OTP confirmation regardless of session state

## Service Base URLs

| Service | Base URL |
|---------|----------|
| Authentication | `https://auth.eduxal.com` |
| (other services coming soon) | — |

## Architecture Diagrams

Exported diagram files (`.svg`) live in `src/content/docs/architecture/diagrams/`. Editable source files (`.drawio`) live in `source/drawio/`.

The following diagrams are planned and will be added as the platform documentation matures:

- **System context diagram** — platform boundary, external actors (users, devices), and external services (WhatsApp/OTP provider, AWS IoT)
- **Service interaction diagram** — how services communicate with each other and with clients at runtime
- **Authentication flow diagram** — step-by-step sequence of the login, verification, setup, and refresh flows
- **Token lifecycle diagram** — issuance, rotation, expiry, and revocation of each token type

Until diagrams are available, refer to the prose descriptions in each service's architecture page and the sequence summaries in the relevant guides.