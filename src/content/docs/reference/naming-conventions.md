---
title: Naming Conventions
description: Field naming, identifier, and URL path conventions used across Eduxal APIs.
---

This page documents the naming and formatting conventions used in Eduxal API request and response bodies, URL paths, and field values. Clients should follow these conventions when building integrations to ensure correct behavior and consistent user experience.

---

## 1. Field Names

JSON request and response bodies use **snake_case** field names — all lowercase with words separated by underscores.

**Examples:**

| Field | Usage |
|-------|-------|
| `access_token` | Authentication token for protected requests |
| `refresh_token` | Long-lived token for rotating the token pair |
| `phone` | User phone number in E.164 format |
| `created_at` | ISO 8601 timestamp of resource creation |
| `device` | Device identifier string supplied at login |

Do not assume camelCase, PascalCase, or hyphenated variants — these will not be parsed correctly by the API.

---

## 2. URL Paths

API paths use **kebab-case** with lowercase letters. All segments are lowercase, and multi-word path segments are separated with hyphens.

**Examples:**

```
/auth/login
/auth/refresh
/user/rename
/user/change-phone
/user/confirm-change-phone
/user/confirm-delete
```

**Path parameters** use curly-brace notation in documentation:

```
/sessions/{id}
```

When making a real request, substitute the literal value in place of the placeholder:

```
DELETE /sessions/a1b2c3d4e5f6
```

Path parameters should be treated as opaque strings. See [Identifiers](#4-identifiers) below.

---

## 3. Phone Numbers

All phone number fields accept and return values in **E.164 format** — the international standard for phone number representation.

**Rules:**

- Must start with `+`
- Country code is required immediately after `+`
- No spaces, dashes, parentheses, or other separators
- Digits only after the `+`

**Valid examples:**

| Number | Region |
|--------|--------|
| `+12025551234` | United States |
| `+254759762268` | Kenya |
| `+447911123456` | United Kingdom |

**Invalid examples** (all rejected with `400 Bad Request`):

| Number | Problem |
|--------|---------|
| `0759762268` | Missing country code and `+` prefix |
| `+254 759 762 268` | Contains spaces |
| `(+254) 759-762-268` | Contains parentheses and dashes |
| `00254759762268` | Uses `00` prefix instead of `+` |

Validate phone number format on the client before submission to provide the user a friendlier error earlier in the flow. The API returns `{ "message": "invalid phone number. Make sure to include country code" }` on failure.

---

## 4. Identifiers

Resource identifiers — such as session IDs — are **opaque strings**. Treat them as arbitrary string values regardless of how they appear.

**Rules:**

- Always store and transmit them as strings (never cast to integer or numeric types)
- Do not parse, split, or interpret their structure — the format may change without notice
- Do not compare them with numeric equality operators
- Equality checks should be exact string comparisons only

**Example:**

```json
{
  "id": "a1b2c3d4e5f6789"
}
```

Even if an identifier looks numeric, treat it as a string.

---

## 5. Boolean Fields

Boolean fields are standard JSON `true` and `false` — unquoted and lowercase.

```json
{
  "verified": true,
  "active": false
}
```

Do not submit or expect stringified booleans (`"true"`, `"false"`, `"1"`, `"0"`).

---

## 6. Null Values

Some endpoints return `null` as the entire response body to signal a successful operation that produces no entity:

| Endpoint | Success response body |
|----------|-----------------------|
| `DELETE /user/confirm-delete` | `null` |

Treat a `null` body paired with a `200 OK` status as a success signal. Do not attempt to parse or destructure it as an object.

---

## 7. Error Messages

Error `message` strings follow a lowercase-with-spaces style:

```json
{ "message": "user not found" }
```

**Important:** Do not use error `message` strings as keys for programmatic branching logic. Their exact wording may change between API versions. Use **HTTP status codes** as the primary signal, and reserve message strings for logging, debugging, and surfacing context-specific guidance to users.

For a full mapping of status codes to message strings, see [Status Codes](./status-codes.md).

---

## Related

- [Status Codes](./status-codes.md) — HTTP status code reference with message mappings
- [Auth Conventions](./auth-conventions.md) — Token format, phone number, and OTP conventions
- [Error Handling](./error-handling.md) — Client-side error handling patterns and retry guidance
- [Timestamps and Timezones](./timestamps-and-timezones.md) — Date and time formatting conventions