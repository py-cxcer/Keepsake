# Keepsake handoff

Written 10 December 2026. `main` is at `1d8105b` (pull requests #1 and #2 merged).

## Get going at home

```powershell
git clone -c core.longpaths=true https://github.com/py-cxcer/Keepsake.git
```

`core.longpaths` is there because a plain clone on Windows failed with "Filename too long".

Share links and the time capsule need the two Netlify functions, so a plain static server is not enough. The Netlify CLI should run both (not tried in this round of work):

```powershell
npx netlify-cli dev
```

It needs `SUPABASE_URL` and `SUPABASE_ANON_KEY`, from your Supabase project settings, in a `.env` file. `.env` is already in `.gitignore`.

There is no build step and no `package.json`.

## Do first

Nothing below has been confirmed on the live site or the real database.

- [ ] In Supabase, run any of sections 4, 5 and 6 of `src/data/supabase-schema.sql` that you have not run yet.
  - 4: short and long links need it to open.
  - 5: run after the new site is live.
  - 6: short link codes. Until it is run, links use the long ID.
- [ ] Check that Netlify deployed `main`.
- [ ] Create a normal share link and open it.
- [ ] Create a capsule set two minutes ahead, share it to your phone, and open it after the countdown.

## What changed

- **Fixes:** shared text is escaped, track links are limited to Spotify and YouTube, the create function validates what it saves, and cleared fields stay cleared.
- **Layout:** long text, phone layouts, ticket, telegram and music pieces. Tabs, buttons and fonts are your original styling.
- **Sharing:** a Share button where the browser has a share sheet, and 10-character link codes. Old long links still work.
- **Time capsule:** a fifth tab. The server does not send the letter until the opening date.

## Where things live

| What | File |
| --- | --- |
| Editor, drafts, share card | `create.html` |
| Recipient view, countdown refetch | `view.html` |
| One renderer per format | `src/formats/` |
| Capsule | `src/formats/capsule.js`, `src/data/capsule-example.json` |
| Tear interaction | `src/components/tear.js` |
| Text escaping and track link check | `src/components/safety.js` |
| Save and load, including the capsule seal | `netlify/functions/` |
| Database setup | `src/data/supabase-schema.sql` |

## Good to know

- Adding a format means touching `create.html` (tab, default data, render, edit, scrape, image export), `view.html` (format list and render), and the format list in `create-artifact.js`.
- A capsule has no long-link fallback on purpose: that link would carry the letter inside it. If saving fails, no link is made.
- The capsule letter is hidden from the recipient until the date, but you can read it in the Supabase dashboard.
- Sliding the record opens the track automatically. You chose to keep that.
- Drafts are saved in the browser, so drafts made at work will not be at home.

## Not tested

Real Supabase, the live site, real phones, Safari, Firefox and printing. Local tests used a stand-in database: 55 backend and 259 browser checks passed. Those test scripts are not in the repository.

## Still open

- No rate limit on creating artifacts.
- `opened_at` is never written.
- The JSON files in `src/data` without `-example` in the name appear unused.
- Saved artifacts are never deleted or expired.

## Ideas for later

Secret-question unlock, wax seal, "opened" stamp, reply stub, a box of received keepsakes, postcard, cassette voice note, Bangla lettering.
