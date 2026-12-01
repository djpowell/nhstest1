# Browser URI routes (React)

| Path            | Description                    |
|-----------------|--------------------------------|
| `/`             | Launch page                    |
| `/login`        | Sign in with an existing user account |
| `/requests`     | Welcome page; List of requests |
| `/requests/new` | Create request form            |
| `/requests/:id` | View a request details         |

# API routes

| Method | Path                                 | Description                                  |
|--------|--------------------------------------|----------------------------------------------|
| `GET`  | `/api/status`                        | Public API health status                     |
| `GET`  | `/api/auth/antiforgery`               | Public; issue a request token and cookie     |
| `POST` | `/api/auth/login`                    | Sign in; requires an antiforgery token       |
| `GET`  | `/api/auth/session`                  | Return current user information or `401`     |
| `POST` | `/api/auth/logout`                   | Clear the browser cookie; requires an antiforgery token |
| `POST` | `/api/request/new`                   | Create a request as the signed-in user       |
| `POST` | `/api/requests/<id>/approval`        | Update request status                        |
| `GET`  | `/api/requests`                      | Return all requests visible to the user      |
| `GET`  | `/api/requests/<id>`                 | Return request details/confirmation form     |
| `GET`  | `/api/locations`                     | Return list of regions                       |
| `GET`  | `/api/locations/<regionId>`          | Return list of sites                         |
| `GET`  | `/api/locations/<regionId>/<siteId>` | Return list of buildings                     |

All request and location endpoints require a valid session. Every unsafe API operation requires the `X-CSRF-TOKEN` header from a fresh antiforgery-token request.

