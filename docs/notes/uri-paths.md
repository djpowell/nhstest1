# Browser URI routes (React)

| Path            | Description                    |
|-----------------|--------------------------------|
| `/`             | Launch page                    |
| `/login`        | TODO implement login later     |
| `/requests`     | Welcome page; List of requests |
| `/requests/new` | Create request form            |
| `/requests/:id` | View a request details         |

# API routes

| Method | Path                                 | Description                              |
|--------|--------------------------------------|------------------------------------------|
| `GET`  | `/api/auth/session`                  | Return current user information          |
| `GET`  | `/api/requests`                      | Return all requests visible to the user  |
| `GET`  | `/api/requests/<id>`                 | Return request details/confirmation form |
| `GET`  | `/api/locations`                     | Return list of regions                   |
| `GET`  | `/api/locations/<regionId>`          | Return list of sites                     |
| `GET`  | `/api/locations/<regionId>/<siteId>` | Return list of buildings                 |
|        |                                      |                                          |

