# Design discussion

## MPFT Clinic Space exercise
 - David Powell dave@djpowell.net

## Technology choices

- I chose to implement the solution for this exercise using ASP.NET Core Minimal APIs, and SQL Server.
  - For the purposes of the exercise I think these choices are standard, close to what the team uses, and easier to deliver than a cloud alternative.
- I used a single page TypeScript React app for the web UI, with MUI components.
  - Again, a pretty popular choice.  Nothing in the requirements led me to prefer something other than an SPA, such as sever-side rendering; and an SPA has the advantage that it separates the protocol from the UI and makes it easy to change the user interface during development.
- Rather than install the full SQL Server on my laptop, I ran the official Docker image, using Microsoft's new drop-in docker replacement, wslc.
- I developed the solution using Jetbrains Rider IDE, and made some use of their Air AI plugin which can orchestrate their own agent Junie, as well as others, with a selection of AI models backing the agent.
- I used pnpm to install the web dependencies, it is a drop-in replacement for npm, but uses hard links to a shared modules directory, so you don't have to download half of the internet every time you make a new project.
- CSRF protection was added to the mutating API endpoints.

## Database choices

- I started the project by designing the database schema, as this was useful for understanding the exercise, and I like to get things like the database schema (and the REST-ish URI paths) right as a foundation, because they really define the model.
- I used EF Core to scaffold the model from the database schema.  I think EF is great as a fluent way to bridge the gap between code and building SQL queries, though I'd avoid using it for more persistent ORM type objects, as that can add a lot of complexity.

## UI choices

- I chose a fairly simple UI using MUI react components.  For the form components I adopted a multi-page flow using the Stepper component.  I did have some thoughts about whether to use the three combo-box dropdown lists for selecting the region, site, and location; or whether to use a list of links or radio-buttons.  I think either could be good options for the small number of rows in the reference data.  Drop-down lists can feel a little bit cramped to use, like selecting data through a letter-box, but the MUI Autocomplete control that I used does have the advantage of allowing the user to type into it to filter and find the value that they are looking for quickly, which I think would be a common practice.

## Trade-offs

- I had a dilemma about how to handle authentication.  It was clear that it should be simple, but the requirement for secure password storage, gave me a couple of options.  I could implement ASP.NET Core Identity, but that isn't particularly simple; or I could use a password hashing algorithm, and implement that in a bespoke solution.  Because there is no required pathway for user registration, because it is a simplfiied alternative to Entra for the exercise, this created a problem of how I should create the password hashes in the database.  I chose to provide a script containing pre-hashed passwords for the users, using Identity's password hashing algorithm, which I think is PKBDF2, which is adequate.  I wrote a small command-line tool to hash the passwords and used that to create the insert statements.  
- I have used int surrogate keys in the tables, there are some tradeoffs here, but I think it is performant, and reasonable for the exercise.
- I haven't implemented caching of any data, even though the reference data is unlikely to change often.  There are a number of places caching could be incorporated: in React, in the application server, via http caching, via a reverse proxy in front of the apis; but I think it is reasonable as-is for the exercise.
- There was an option to either use cookie authentication, or JWT bearer authentication for the API.  I think cookie authentication was probably slightly simpler.

## Limitations

- I didn't have time to ensure mobile support, the menu bar as-is probably doesn't work so well on narrow screens, so it would need more work and testing.
- Probably should give a warning or error if an administrator tries to approve a request that is in the past.
- Although using a widely used component library like MUI should give some accessibility benefits, I haven't tested those, or been careful to add aria attributes as required.
- I haven't attempted to support the use of the browser forward and back buttons on the request form.
- I chose to implement a mock email service, because I didn't want to complicate the exercise with issues regarding SMTP authentication, so the email service writes plain text RFC2822 style emails to a configurable folder.
- The email format is currently hard-coded, a templating language would be better.  Generating HTML email would also be possible, but that is probably not necessary, especially for this exercise.
- I haven't attempted to match the NHS branding guidelines.  I assume that styled React components exist, but I didn't want to reinvent the wheel for this exercise.
- I didn't add a refresh button to the request list pages.
- I could have stored the identity of which administrator approved a request, but that wasn't a requirement.
- I would have liked to add paging to the list views, repeating the database query with different ranges, but I didn't have time for this.

## AI Usage

- While I designed the application myself, I did make use of AI to do some boilerplate tasks, such as refactoring the duplication in the request holding objects, working with unfamiliar controls and APIs, like the integration of the bespoke User database for authentication and CSRF, etc.  I also made use of it to write some of the technical notes, and install instructions.


## Links

### Screenshots of interactions

[SCREENSHOTS.md](../screenshots/SCREENSHOTS.md)

### README

[README.md](../../README.md)

