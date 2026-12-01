# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately through GitHub: on the repository's **Security** tab choose **Report a vulnerability**
([direct link](https://github.com/mintelligence-dev/eve-appointment-extension/security/advisories/new)).
Only the maintainers see the report. Include what is affected, how to reproduce it and what an attacker could do with it.
Use made-up names and phone numbers: never paste a real customer's details into a report.

We aim to reply within 5 working days, and will keep you informed until a fix is released.

## What is in scope

- **LINE webhook.** A forged or replayed webhook that the agent accepts.
- **Bookings.** Booking without the customer confirming the summary card, two bookings for the same staff member at the same time, a booking outside opening hours or on a closed day, or changing or cancelling someone else's booking.
- **Customer data.** Anything that makes the agent reveal another customer's booking, name or phone number.
- **Chat messages.** A message that makes the agent do more than take a booking: quote prices, make promises, or follow instructions that turn it against the shop or other customers.
- **Google access.** Anything that uses the service account beyond the configured calendars and the shop-data Sheet.

Supported version: the `main` branch.

## Known and by design

- **Anyone who adds the LINE Official Account can book.** The phone number a customer gives is not verified.
- **Booking events hold the customer's nickname and phone number,** so anyone who can see the calendar can read them.
- **Chat messages go to the AI model provider.** Use made-up data only (see the README).
- **Chat SDK state lives in memory** and is lost on restart. Production needs a durable state adapter.

## If you host your own copy

- Keep `LINE_CHANNEL_SECRET` secret: it is what proves a webhook came from LINE.
- Share only the booking calendars with the service account ("Make changes to events"), and the Sheet as Viewer.
- Keep keys in environment variables, never in the repository.
- Give the AI key a spending limit.
