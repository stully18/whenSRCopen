# Rider SRC & Coppola Pool hours

Use Node.js 22 or 24. Run `npm ci`, then `npm run dev` and visit http://localhost:3000. Run `npm test` for schedule and chat checks and `npm run build` for production.

## Vercel

Import this repository as a Next.js project in your eligible free Hobby workspace. Keep default build settings. Under Settings → Environment Variables, add `OPENROUTER_API_KEY` for Production and any desired preview environments, save, and deploy or redeploy. For local testing use an untracked .env.local file. Never prefix the key with NEXT_PUBLIC_.

Only typed questions go to OpenRouter via /api/chat with up to three prior questions. The server uses openrouter/free. Without a key or on provider failure, AJ gives today's hours and the phone number. The five suggestions run locally. The six-request/minute IP limit is per warm instance and resets on cold starts. Shared networks can share a limit.

## Updating hours

Edit only [lib/schedule.js](lib/schedule.js), then test and redeploy. Times are Eastern, with inclusive opening and exclusive closing. Regular weeks apply outside all exceptions. Each week contains seven Sunday-first entries, either null for closed or a pair of 24-hour times.

Add one of these objects to the relevant facility’s exceptions array. Both dates are inclusive. Put more specific ranges first when they overlap.

```js
// One-day closure
{ from: '2027-03-08', to: '2027-03-08', week: null },
// Weekday break hours using the short shift defined in the file
{ from: '2027-03-07', to: '2027-03-13', week: [null, short, short, short, short, short, null] },
```

For a new winter season, change winter to the first displayed day and first day of resumed SRC semester hours. Keep closure ranges in chronological order for the holiday reopening suggestion. Update seasonal test expectations when retiring old ranges.
