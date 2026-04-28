---
title: Authentication Overview
---

# Authentication Overview

The Authentication service is responsible for:

- phone-based user verification
- account setup for new users
- access and refresh token issuance
- user account management actions
- session management
- account deletion confirmation

## Core concepts

### Verification codes
Verification codes are delivered over WhatsApp and are used for flows such as:

- login verification
- phone number change confirmation
- account deletion confirmation

### Tokens
The service uses bearer tokens for authenticated access.

Documented token types include:

- access token
- refresh token
- setup token

## Related pages

- [API Reference](./api.md)