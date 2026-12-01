# Authentication exercise notes

This exercise authenticates against the existing `ef.Users` table and intentionally retains its plaintext passwords. Plaintext credential storage is unsafe; this design is not production-ready. Migrate passwords to a proper password-hashing scheme and complete an operational security review before production use.

The persistent `nhstest1.session` cookie is `HttpOnly`, `SameSite=Lax`, and scoped to `/`. It is marked `Secure` outside local development, so deploy the API over HTTPS. Its authentication ticket expires 30 minutes after login, with no sliding renewal. Cookies from the previous custom session implementation will no longer authenticate.

Logout clears the browser cookie but cannot revoke a copy: a copied cookie remains usable until expiry, even after logout or another login. Claims are captured at login and are not refreshed from the database, so deleted users and changed roles remain valid in an existing cookie until it expires.

Cookie authentication uses ASP.NET Core Data Protection. Cookie validity across restarts depends on retaining the keys; multi-instance deployments need shared, persistent keys protected with appropriate access controls and encryption at rest.

Fetch `/api/auth/antiforgery` before every unsafe API operation and send its request token in `X-CSRF-TOKEN`. Obtain a fresh token after login or logout because antiforgery tokens are bound to the current identity.