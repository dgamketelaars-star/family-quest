# 🏆 Family Quest

**Daily missions, coins, fun and a little bit of chaos.**

Family Quest is a mobile web app I built for my own family to turn chores and time together into
a game. Family members earned coins for missions, answered a question of the day and competed
for the weekly win. Scores synced live between everyone's phones, and the app sent push
notifications.

> **Portfolio showcase, not a live demo.** The app was built for private family use and was in
> daily use with a live Supabase backend. For privacy and security, the backend has been
> intentionally disabled for this public version: the family's game data has been removed, Row
> Level Security is enabled on every table and API access has been revoked. Live project
> credentials are not included in this repository.

<p align="center">
  <img src="docs/home.jpg" alt="Home screen with the banner, last weekly winner and leaderboard podium" width="250">
  &nbsp;
  <img src="docs/team.jpg" alt="Player cards with coins, streak and lifetime total" width="250">
  &nbsp;
  <img src="docs/question.jpg" alt="Question of the day with everyone's answers" width="250">
</p>
<p align="center"><sub>Screenshots rendered locally with sample data and neutral player names.</sub></p>

## Key features

- **Mission board.** Chores and kind gestures were worth coins: dishwasher, vacuuming, cooking
  dinner, being in bed on time. "Compliment everyone" and "hug everyone" counted at most twice a
  day per person.
- **Random missions and challenges** for a bit of daily chaos.
- **Question of the day.** Everyone answered, and all answers appeared together on one board.
- **Leaderboard and weekly winner.** A podium for the current week. Every Sunday evening the
  winner was saved and weekly coins reset, while lifetime totals and streaks kept counting.
- **Live updates.** Coins, answers, the daily question and the weekly winner synced instantly
  between phones, with a toast and a coin sound when someone scored.
- **Push notifications** through Firebase Cloud Messaging, also when the app was closed.
- **Installable app (PWA)** with a home-screen icon and offline caching.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS and JavaScript, no framework or build step |
| Database | Supabase (PostgreSQL), accessed with `supabase-js` |
| Live sync | Supabase Realtime (`postgres_changes` subscriptions) |
| Push notifications | Firebase Cloud Messaging with a background service worker |
| Hosting | Firebase Hosting |
| Installable app | Web app manifest and a caching service worker |

## Architecture

```
Phone (browser / installed PWA)
 ├─ index.html, style.css, script.js     UI and game logic
 ├─ supabase-js ──────────────────────▶  Supabase PostgreSQL: players, coins, answers, game state
 │   └─ Realtime subscriptions ◀──────   changes from other phones, pushed instantly
 ├─ Firebase Messaging ──────────────▶   device token stored in Supabase (device_tokens)
 └─ service workers                      offline cache + background push notifications
```

| File | Purpose |
|---|---|
| `index.html`, `style.css` | Page layout and styling |
| `script.js` | Game logic, Supabase reads and writes, realtime subscriptions, notifications |
| `family.config.js` | The players: name, avatar and internal key |
| `config.example.js` | Placeholder project settings (Supabase and Firebase) |
| `service-worker.js` | Offline cache for the installable app |
| `firebase-messaging-sw.js` | Receives push notifications in the background |
| `manifest.json` | Name, icons and colours for installing the app |
| `schema.sql` | Database schema of the original backend |

### Database

[`schema.sql`](schema.sql) is the schema of the original Supabase database, limited to this
app's six tables:

| Table | Holds |
|---|---|
| `players` | Each player's weekly coins, lifetime total, streak and last active day |
| `coin_events` | Every coin award, for the history feed and live notifications |
| `daily_answers` | Answers to the question of the day, one per player per day |
| `game_state` | The day's question, challenge and random mission, shared by all phones |
| `weekly_winners` | The winner of each week |
| `device_tokens` | Push notification tokens per device |

The end of the file shows the current, locked-down state: Row Level Security enabled on all
tables with no policies, and all privileges revoked from the public API roles.

## Running it with your own backend

The code is complete, but this repository ships without a backend. To run it yourself:

1. Create a Supabase project and run the table definitions from `schema.sql`. Leave out the final
   security section, or replace it with RLS policies that fit how you sign users in. Add one row
   per player to `players`, using the names in `family.config.js`.
2. For push notifications, create a Firebase project with Cloud Messaging.
3. Copy `config.example.js` to `config.js` and fill in your project values.
4. Serve the folder with any static web server, or deploy it with Firebase Hosting.

The original app was made for one family and has no user accounts. Before sharing your own
version with others, add Supabase Auth and Row Level Security policies.
