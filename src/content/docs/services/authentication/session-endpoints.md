---
title: Session Endpoints
description: Documentation for session management endpoints in the Eduxal Authentication service.
---

A **session** represents an authenticated device context. When a user logs in or completes registration, a session is created and bound to a device label. Sessions are backed by a refresh token — revoking a session prevents that token from being used to issue new access tokens.

Use these endpoints to let users view and manage their active sessions — for example, to build a "manage devices" screen or to implement remote sign-out.

---

## GET /sessions

Returns all active sessions belonging to the authenticated user. An empty array is a valid, non-error response.

> 🔑 **Requires access token**

### Request

```http
GET https://auth.eduxal.com/sessions
Authorization: Bearer <access-token>
```

### Success Response — 200 OK

Returns a **top-level JSON array** of session objects. The array may be empty if no sessions are active.

```json
[
  {
    "id":      "<session-id>",
    "device":  "Ubuntu Linux, Bruno",
    "created": "2025-04-01T10:00:00Z",
    "ttl":     "2025-07-10T10:00:00Z"
  }
]
```

| Field     | Type     | Description                                                        |
|-----------|----------|--------------------------------------------------------------------|
| `id`      | `string` | Unique session identifier. Use this when revoking a session.       |
| `device`  | `string` | Human-readable label provided by the client at login.              |
| `created` | `string` | ISO 8601 timestamp of when the session was created.                |
| `ttl`     | `string` | ISO 8601 timestamp of when the session (and its refresh token) expires. |

> **Note:** The response is a top-level JSON array, not a wrapped object like `{ "sessions": [...] }`.

### Error Responses

| Status | Message                  | Cause                                           |
|--------|--------------------------|-------------------------------------------------|
| `401`  | `unauthorized`           | Header missing, wrong prefix, or token expired. |
| `403`  | `permission denied`      | Token is a refresh token or setup token.        |
| `500`  | `internal server error`  | An unexpected server-side error occurred.       |

---

## DELETE /sessions/{id}

Deletes (revokes) a specific session, immediately preventing any future token refresh for it. This is the mechanism for "log out of a device." The operation is **idempotent** — deleting a session that does not exist returns `200`.

> 🔑 **Requires access token**

### Request

```http
DELETE https://auth.eduxal.com/sessions/<session-id>
Authorization: Bearer <access-token>
```

### Path Parameters

| Parameter | Type     | Description                                                              |
|-----------|----------|--------------------------------------------------------------------------|
| `id`      | `string` | Session identifier to revoke. Use the `id` returned by `GET /sessions`.  |

### Success Response — 200 OK

```json
null
```

Returned whether the session was successfully deleted or did not exist.

### Error Responses

| Status | Message                  | Cause                                                                        |
|--------|--------------------------|------------------------------------------------------------------------------|
| `400`  | `invalid id`             | The `{id}` path segment is not a valid session identifier.                   |
| `401`  | `unauthorized`           | Header missing, wrong prefix, or token expired.                              |
| `403`  | `permission denied`      | Token is wrong type; or the session exists but belongs to a different user.  |
| `500`  | `internal server error`  | An unexpected server-side error occurred.                                    |

> 🚨 **Revoking your own active session:** After deleting the session associated with the current device, clear all locally stored credentials (access token, refresh token) and treat the user as signed out. They will need to sign in again.

### Notes

- Use the `id` value returned by `GET /sessions` — do not construct or guess identifiers.
- Deleting a session that does not exist is treated as a successful no-op (`200 null`).
- Revoking a session does not immediately invalidate an existing access token that was already issued for it. Access tokens remain valid until they expire naturally. Only the ability to refresh is removed.