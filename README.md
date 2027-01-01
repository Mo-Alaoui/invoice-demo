# Invoice demo

Turns a photo of a supplier invoice into a checked record in an SQL database.

**Photo → Claude reads it → code checks it → a person says "Valid" → saved**

Claude only reads the photo. Normal code checks the numbers, and nothing is saved before a person agrees.

## Install

You need Node.js 22.13 or newer.

```
npm install
```

## Connect Claude (choose one)

**A. Claude API.** Copy the example file, then put your Anthropic API key in `.env`:

```
cp .env.example .env
```

The key stays on the server. Git ignores `.env`.

**B. Claude Pro plan, for tests on your own computer.** No API key needed. Install Claude Code and sign in with your Pro account:

```
npm install -g @anthropic-ai/claude-code
claude
```

Leave `ANTHROPIC_API_KEY` empty.
## Run

```
npm start
```

Open http://localhost:3000. To try it, use `invoice-images/invoice-1.png` or `invoice-images/invoice-2.png`, or any invoice photo of your own (JPG or PNG, 5 MB max).

## Test the checks

```
npm test
```

## Files

| File | Job |
| --- | --- |
| `src/reader.ts` | sends the photo to Claude, gets JSON back |
| `src/checks.ts` | all the checks, no AI |
| `src/db.ts` | the SQL tables and queries |
| `src/invoice.controller.ts` | the 4 routes: read, check, save, list |
| `public/index.html` | the page |

## Database

SQLite, in one file: `invoices.db`, created at the first start. It is built into Node.js, so there is nothing to install. The queries are plain SQL, with no ORM.
There are two tables: `invoices`, and `items` (each item belongs to one invoice).

## Good to know

- The photo is sent to Anthropic to be read. It is not stored by this demo.
- If an invoice has no tax, type 0.
