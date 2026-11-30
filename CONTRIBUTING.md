# Contributing

Thanks for helping. Issues and pull requests are welcome in English or Thai.

## Before you start

- **A bug or a small fix:** open a pull request directly.
- **A new feature or a change in behaviour:** open an issue first, so we can agree on the shape before you write it.
- **A security problem:** do not open an issue. See [SECURITY.md](SECURITY.md).

## What this project will not accept

The rules below are the point of the project. A change that weakens one will be declined, however useful it is otherwise.

- The agent offers only times that `get_available_slots` read from the calendar. The model never makes up a free time.
- Nothing is booked until the customer confirms the summary card, and `book_appointment` checks the calendar again before it writes.
- The agent asks only for a nickname and a phone number. It never asks for an ID card number or an address.
- Shop details come from the Google Sheet, not from code: `agent/instructions.md` stays the same for every business.
- The agent never quotes prices or promotions.
- Test and sample data are made up. Do not add real names, phone numbers, calendars or customer messages.

## Set up

Needs Node 24.

```bash
git clone https://github.com/mintelligence-dev/eve-appointment-agent.git
cd eve-appointment-agent
npm install
npm test
```

| Folder | What it is |
|---|---|
| `agent/` | The eve agent: instructions, tools, the LINE channel and the booking logic in `agent/lib/` |
| `test/` | Unit tests for the parts that need no network, such as free-slot maths |
| `docs/` | Setup guides, in English (`*.md`) and Thai (`*.th.md`) |
| `templates/` | The shop-data Sheet template |

Run the agent locally with `npm run dev`. The [README](README.md) lists the environment variables it needs.

## Before you open a pull request

```bash
npm run typecheck
npm test
LINE_CHANNEL_SECRET=x LINE_CHANNEL_ACCESS_TOKEN=x npm run build
```

- Add or update a test for any change to the rules in `agent/lib/slots.ts`.
- If you change how something behaves, update the guide that describes it, in both `docs/*.md` and `docs/*.th.md`, or say in the pull request that the Thai text needs doing.
- Say in the pull request what you tested and what you could not test.
- Never commit keys or `.env.local`.

## Style

- New code comments, commit messages and pull requests are in English.
- Text shown to customers is in Thai first, with English when the customer writes in English.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `feat: …`, `fix: …`, `docs: …`.

## Conduct

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
