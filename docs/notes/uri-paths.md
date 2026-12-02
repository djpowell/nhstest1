# Browser URI routes (React)

| Path            | Description                    |
|-----------------|--------------------------------|
| `/`             | Pending requests |
| `/login`        | Sign in with an existing user account |
| `/requests`     | All personal requests |
| `/requests/pending` | Submitted requests |
| `/requests/processed` | Approved or rejected requests |
| `/requests/new` | Create request form; requester role only |
| `/requests/:requestId` | View request details |
| Any other browser path | Not found page |

The request pages require a session; signed-out users are redirected to `/login` with the original location saved for the return journey. The login and not found pages are public.

# API routes

| Method | Path                                 | Description                                  |
|--------|--------------------------------------|----------------------------------------------|
| `GET`  | `/api/status`                        | Public API health status                     |
| `GET`  | `/api/auth/antiforgery`               | Public; issue a request token and cookie     |
| `POST` | `/api/auth/login`                    | Sign in; requires an antiforgery token       |
| `GET`  | `/api/auth/session`                  | Return current user information or `401`     |
| `POST` | `/api/auth/logout`                   | Clear the browser cookie; requires an antiforgery token but not a session |
| `POST` | `/api/request/new`                   | Create a request as the signed-in user; requires the `Requester` role |
| `POST` | `/api/requests/<id>/approval`        | Accept or reject a submitted request         |
| `GET`  | `/api/requests`                      | Return personal requests or administrator status lists |
| `GET`  | `/api/requests/<id>`                 | Return request details for the owner or an administrator |
| `GET`  | `/api/locations`                     | Return list of regions                       |
| `GET`  | `/api/locations/<regionId>`          | Return list of sites                         |
| `GET`  | `/api/locations/<regionId>/<siteId>` | Return list of buildings                     |

All request and location endpoints require a valid session. The listed POST endpoints require the `X-CSRF-TOKEN` header and corresponding antiforgery cookie; the client fetches a token before each POST. Login is limited to five attempts per minute per remote IP (`429` when exceeded). API authentication failures return `401` or `403` rather than redirecting to a login page.

Request, region and site IDs in API paths must be integers. Request details return `404` both for a missing request and for another user's request when the caller is not an administrator. The buildings endpoint filters by site ID only; it does not validate that the site belongs to the supplied region. Unmatched `/api` paths return `404` rather than the React application; unmatched non-file paths outside `/api` fall back to the application, which displays its not found page.

The pending and processed views show all users' requests to administrators and only the signed-in user's requests to requesters.

`GET /api/requests` supports these query variations:

| Query | Result |
|-------|--------|
| No parameters or `?scope=mine&status=all` | All requests belonging to the signed-in user |
| `?scope=mine&status=submitted` | The signed-in user's submitted requests |
| `?scope=mine&status=decided` | The signed-in user's approved or rejected requests |
| `?scope=all&status=submitted` | All users' submitted requests; requires the `Administrator` session role |
| `?scope=all&status=decided` | All users' approved or rejected requests; requires the `Administrator` session role |

`scope` defaults to `mine` and `status` defaults to `all`; `status` may be supplied without `scope`. `scope=all&status=all`, unknown or empty values, repeated parameters, and unknown query parameters return `400`. A non-administrator requesting `scope=all` receives `403`. The requester ID and role come from the authenticated session, not query parameters. Administrators may also use the personal `scope=mine` variations.

The status filters compare `DimStatus.StatusCaption` with `Submitted`, `Approved`, and `Rejected`. The repository does not contain authoritative production dimension seeds, and request creation assumes submitted status ID `1`; before deployment confirm the deployed captions and ID assumption, and update the status handling consistently if they differ.

The approval endpoint accepts `{"decision":"accept"}` or `{"decision":"reject"}`; the route ID identifies the request. It requires a signed-in user whose current database role ID is `2`, and a valid `X-CSRF-TOKEN` header. It only transitions requests still at Submitted (`StatusId = 1`). Acceptance sets status ID `2` and the approval timestamp; rejection uses the unique `DimStatus` caption `Rejected`. After the update, it sends a decision email to the requester. It returns `204` on success, `400` for invalid decisions, `403` for non-administrators, `404` for missing requests, `409` if the request was already decided, and a safe `500` if the status lookup data is invalid.

