# Manual Testing

## Getting ready

Follow the [README](../README.md) to start the app and its database. Use test data and have a requester, another requester and an administrator available; keep their passwords out of your notes. A second browser profile is handy for switching users. You can note each check as **pass / fail / skipped**, with a short note and request ID if useful.

Keep a SQL client and the email folder handy for the extra checks below. The development email folder is `Server\Emails` unless `EmailFolder:Folder` is configured differently. Emails are saved as `.eml` files; they aren't actually sent by SMTP. Notice which files already exist before making a decision, and don't delete anyone else's data or emails. Don't rerun seed scripts on an existing database just to clean up.

### Read-only SQL evidence

These are optional, read-only checks. Find a new request by its requester and values, then note its ID (the submission screen doesn't show it). Don't select password hashes.

```sql
SELECT u.UserId, u.Name, u.Email, r.RoleCaption
FROM ef.Users AS u JOIN ef.DimRoles AS r ON r.RoleId = u.RoleId;

SELECT b.BuildingId, b.BuildingName, s.SiteName, r.RegionName
FROM ef.Buildings AS b JOIN ef.Sites AS s ON s.SiteId = b.SiteId
JOIN ef.Regions AS r ON r.RegionId = s.RegionId;

SELECT q.SpaceRequestId, u.Name, u.Email, st.StatusId, st.StatusCaption,
       q.CostCode, q.BudgetHolderName, q.BudgetHolderEmail,
       r.RegionName, s.SiteName, b.BuildingName, q.BuildingId,
       q.RequestedStartTime, q.RequestedEndTime, q.SinkRequired, q.CouchRequired,
       q.AdditionalRequirements, q.RequestCreatedTime, q.RequestApprovedTime
FROM ef.SpaceRequests AS q JOIN ef.Users AS u ON u.UserId = q.RequesterUserId
JOIN ef.DimStatus AS st ON st.StatusId = q.StatusId
JOIN ef.Buildings AS b ON b.BuildingId = q.BuildingId
JOIN ef.Sites AS s ON s.SiteId = b.SiteId
JOIN ef.Regions AS r ON r.RegionId = s.RegionId
ORDER BY q.SpaceRequestId DESC;
-- For one request, add WHERE q.SpaceRequestId = <request-id> before ORDER BY.
```

## Try it out

### 1. Sign in and out

- While signed out, open `/requests/pending`: you should be taken to sign in.
- Try an invalid email, then a valid email with a blank password. Check for `Enter a valid email address.` and `Enter your password.` respectively.
- Try a made-up email and a wrong password, then a real user's email with the wrong password. Both should say `Invalid email or password.` and leave you signed out. A real user paired with another user's password should also fail, provided the passwords differ.
- Sign in with the requester and check the name, role and navigation. Sign out and revisit the protected page: you should need to sign in again. Sign in as the other requester too, and check you see that user's identity. Several failed attempts can temporarily trigger a rate-limit message; wait a minute before trying again.

### 2. Navigation and empty lists

As a requester, visit My Pending Requests, My Processed Requests and My Requests, and try browser Back and Forward. Empty lists should say there are no requests; existing rows should belong to the signed-in requester. Try `/no-such-page` and check for the not-found page.

### 3. Play with the dates

Open New request. Check that your name and email are shown and Back is disabled on the first step.

- Leave both dates blank, then fill only one; Next should stay disabled. Try clearing either field after entering valid dates, and try an incomplete or invalid date: you shouldn't be able to continue until both are valid.
- Use the date/time picker and also try typing a date and time. Set the end equal to the start, then earlier than the start: Next should be disabled and the duration area should warn that the end must be after the start.
- Set the end one minute after the start: Next should be enabled and the duration should show `1 minute`. Try a longer interval across days and hours and check the displayed duration changes. Move the start after the end: the old end stays in place, but the warning returns and Next is disabled until you fix it.
- The end picker uses the start as its minimum. The controls may let you type an invalid value; the important check is that it can't advance to submission. Past dates aren't explicitly forbidden, so don't assume they are invalid. Continue with valid dates, go Back, and check both values are still there.

### 4. Choose a location

With valid dates, go to Select Location. Next should be disabled without a building. Pick a region, site and building, checking that the choices follow the parent selection. Change the region and then the site: the dependent selections should clear, and you must choose a building again. Go Back and Next to check your selections are retained. Try Cancel and check you return to request history without creating a request or email.

### 5. Requirements and administrator details

Start another request and move on to Select Requirements. Toggle Sink Required and Clinical Couch Required on and off, and enter some recognisable additional requirements. Go Back and Next and check your choices survive.

On Administrators, leave fields blank and try whitespace for the cost code and name; Next should stay disabled. With the other fields filled in, try an empty email and examples such as `not-an-email`, `person@`, `@example.com` and `person@example`; Next should stay disabled. Move focus away from each nonblank invalid email: expect `Budget holder email must be valid.` Correct it to something like `person@example.com`; the message should clear and Next should become available. Change it back to an invalid value and check Next is disabled again. The app checks basic email format, not whether the address exists. Use a cost code of at most 10 characters for submission.

### 6. Check the confirmation and submit

- On Confirmation, compare the summary with the dates, location, requirements and administrator details you entered. Go Back, change something, and return: the summary should reflect the change and retain the other values.
- Read or scroll the agreement. Finish should be disabled until `I agree to the terms above` is checked. Check it, then uncheck it and confirm Finish is disabled again; check it once more and click Finish once.
- Expect `Submitting…` while the request is being submitted, then the pending list and `Your request has been submitted for approval`. Find the new row in SQL: it should be owned by the requester, have status `Submitted`, a null approval time and matching values. Submission itself doesn't create an email.
- Make a second distinct request so you have one each to accept and reject.

### 7. Lists and details

Find your submitted request in My Pending Requests and My Requests; it shouldn't be in My Processed Requests yet. Select View, compare the details, and use Return to requests. There should be no decision buttons for a requester. Sign in as the other requester: the first user's request should not appear, and opening `/requests/<id>` for it should return an error rather than its details.

## Try the administrator view

### 8. Accept a request

Sign in as the administrator and open Outstanding Requests. View one of the new requests, check its details and select Accept. You should return to the list with `Request processed - an email has been sent to <requester email>`. It should move from outstanding to Processed Requests; the requester should see it in their processed list and history. Reopen it: Accept and Reject should no longer be offered. SQL should show `Accepted` (2) and a non-null UTC `RequestApprovedTime`.

### 9. Reject a request

View the other submitted request and select Reject. Check the same success notice, list movement and lack of decision buttons. SQL should show `Rejected` (3 in the supplied seed) and a null `RequestApprovedTime`.

For each decision, find the new GUID-named `.eml` file in the email folder. Check the configured sender, the requester's address (not the budget holder's), the subject `Space request <id> approved` or `Space request <id> rejected`, and the outcome and request details in the body. Compare the ID and values with SQL. Times may differ by time zone; the rejected email says `Not approved` for the approval time.

### 10. A few more things to try

- As administrator, open `/requests/new`: expect `Only requesters can create a new request.` Administrator outstanding and processed lists include other users' requests; Request History is for the administrator's own requests.
- Open a request ID that doesn't exist (check SQL first): expect an error rather than request details.
- Open the same pending request in two administrator browser profiles. Accept it in one, then try Reject in the stale other view: expect an already-decided error and refreshed status. SQL should still show Accepted and only the first decision should have created an email.
- If you have time, leave a signed-in session idle for over 30 minutes, then reload a protected page. You should need to sign in again; an already-open page can remain visible until a reload or protected operation.

If a decision reports an email error, check SQL before retrying: the decision is saved before the email file is written, so it may already be accepted or rejected even though no complete email was created.

