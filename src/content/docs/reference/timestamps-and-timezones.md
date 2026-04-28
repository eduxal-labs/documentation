---
title: Timestamps and Timezones
description: Timestamp formats and timezone conventions used across Eduxal APIs.
---

All timestamps returned by Eduxal APIs follow a consistent format and timezone convention. Clients must parse and display them correctly to avoid showing incorrect times to users.

---

## 1. Timestamp Format

All timestamps in Eduxal APIs use **ISO 8601 / RFC 3339** format in **UTC**, denoted by a `Z` suffix:

```
2024-01-15T14:30:00Z
```

**Rules:**

- Always UTC — no timezone offsets in API responses (e.g., `+03:00` will never appear)
- Always includes full date and time — date-only values are not used
- Always includes seconds
- Fractional seconds are optional and may or may not be present — parse defensively

Do not compare timestamps by string equality or lexicographic sorting unless you have confirmed both values are in the same normalized format. Always parse to a native date/time type before comparing or computing durations.

---

## 2. Parsing Guidance

| Language / Platform | Recommended approach |
|---------------------|----------------------|
| JavaScript | `new Date(isoString)` or `Date.parse(isoString)` |
| TypeScript | Use the built-in `Date` type, or a library such as `date-fns` or `dayjs` for richer utilities |
| iOS (Swift) | `ISO8601DateFormatter` from `Foundation` |
| Android (Kotlin) | `Instant.parse(isoString)` or `ZonedDateTime.parse(isoString)` from `java.time` |
| Python | `datetime.fromisoformat()` (3.11+) or `dateutil.parser.isoparse()` |
| Rust | `chrono::DateTime::parse_from_rfc3339()` |

All of these handle the `Z` suffix correctly. Avoid manual string splitting or regex-based parsing — use a proper date library to prevent subtle errors around DST boundaries and leap seconds.

---

## 3. Displaying Timestamps

Server responses always carry UTC timestamps. When presenting times to a user, convert to their local timezone at the **display layer only** — not when storing, comparing, or transmitting values.

**Best practice:**

- Store timestamps internally as UTC (or as a parsed `Date` / `Instant` object that is inherently UTC-aware)
- Convert to local time only at the moment of rendering
- Use the user's device locale for formatting (e.g., `Intl.DateTimeFormat` in JavaScript)

**Never** store or persist the localized string representation — it cannot be reliably parsed back, and it couples your data to a specific locale and timezone.

---

## 4. TTL Values

Time-to-live values described in the Authentication service documentation are expressed as human-readable durations rather than as timestamps:

| Token type | TTL |
|------------|-----|
| Access token | 2 days |
| Refresh token | 52 days |
| Setup token | 15 minutes |

Treat these as approximate guidance for client-side token management decisions (e.g., proactive refresh scheduling). Do not hardcode these durations as constants in production clients — the server is the authoritative source for token validity. A token is valid until it is rejected with `401 Unauthorized`, regardless of what the client-side TTL suggests.

---

## 5. Epoch Timestamps

Some API fields may return Unix epoch seconds as an integer rather than an ISO 8601 string. These values are always UTC.

To convert in JavaScript:

```js
const date = new Date(epochSeconds * 1000);
```

Note the multiplication by `1000` — JavaScript's `Date` constructor expects **milliseconds**, not seconds. Omitting this is a common source of incorrect dates (results in a date in January 1970).

If a field returns epoch milliseconds instead of seconds, no multiplication is needed:

```js
const date = new Date(epochMilliseconds);
```

Check the specific endpoint's documentation to confirm whether a numeric timestamp field is in seconds or milliseconds.

---

## 6. Related

- [Auth Conventions](./auth-conventions.md) — Timestamp fields returned by authentication endpoints
- [Naming Conventions](./naming-conventions.md) — Field naming patterns, including date/time fields
- [Glossary](./glossary.md) — Definitions of terms used in this documentation