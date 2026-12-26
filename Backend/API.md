# Dreamcatcher API

Base URL: `http://localhost:4000/api/v1`

The API accepts JSON. Protected endpoints require the header
`Authorization: Bearer <token>`. Errors use `{"error":"Message"}`.

## Endpoints

| Method | Path | Authentication | Success |
| --- | --- | --- | --- |
| GET | /health | No | 200 |
| POST | /users | No | 201 |
| POST | /auth/login | No | 200 |
| GET | /profile/me | Yes | 200 |
| PUT | /profile/password | Yes | 200 |
| DELETE | /profile/me | Yes | 200 |
| GET | /favorites | Yes | 200 |
| POST | /favorites | Yes | 201 |
| DELETE | /favorites/:id | Yes | 200 |
| GET | /queue | Yes | 200 |
| POST | /queue | Yes | 201 |
| DELETE | /queue/:id | Yes | 200 |

Paths are relative to the base URL.

## Request and response examples

### Health

`GET /health` returns:

```json
{"status":"ok"}
```

### Registration and login

`POST /users` accepts:

```json
{"name":"demo-user","password":"Example123"}
```

Registration returns the new user's ID and name. Usernames are unique.
Passwords must contain at least eight characters, an uppercase letter, a
lowercase letter and a number, and fit within 72 UTF-8 bytes.

`POST /auth/login` accepts:

```json
{"name":"demo-user","password":"Example123","rememberMe":false}
```

It returns `{"token":"<token>","user":{"name":"demo-user"}}`.
Tokens expire after one day, or 30 days when Remember Me is enabled.

### Profile

`GET /profile/me` returns the user's ID, name and creation date. Password
hashes are not returned.

`PUT /profile/password` accepts:

```json
{"oldPassword":"Example123","newPassword":"NewExample123"}
```

`DELETE /profile/me` deletes the account and its saved favorites and queue items.

### Favorites

`POST /favorites` accepts:

```json
{"episodeId":"123","podcastId":"456","title":"Example episode"}
```

`GET /favorites` returns `{"favorites":[...]}`. Each episode can be saved
once per user. Deletion uses the saved document's `_id`, not the episode ID.

### Queue (saved playlist)

`POST /queue` accepts:

```json
{"itemType":"episode","itemId":"123","podcastId":"456","title":"Example episode"}
```

`GET /queue` returns `{"queue":[...]}`. Each item type and ID combination
can be saved once per user. Deletion uses the saved document's `_id`.
The API also accepts item type `podcast` for compatibility.

## Local development

The app is intended for local use only. Passwords are hashed with bcrypt,
JWTs are signed with an environment-supplied secret, and protected routes
scope saved data to the authenticated user. Docker logs contain request
methods, status codes and durations, not request bodies or tokens.

Email-based password recovery is not available. Logout clears the browser
session; existing JWTs remain valid until expiration unless the account is
deleted or the signing secret is changed. This is not a production-ready
authentication system.
