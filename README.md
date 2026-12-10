<img width="162" height="44" alt="Keepsake" src="https://github.com/user-attachments/assets/cb1fa655-e438-42d2-9430-d431ef1e5d14" />

## Keepsake

There is something about physical paper that a text message will never
have. A receipt gets folded into a wallet. A ticket stub gets tucked into
a book. A telegram gets kept in a drawer for forty years. These things
survive because holding them means something. A message on a screen
disappears into a scroll of a thousand other messages. A piece of paper
in your hand does not.

Keepsake started from a simple question: what if the messages we send
each other, the small ones and the big ones, could feel like that again.
A date proposal that has to be torn open to be accepted, instead of
answered with a thumbs up. A poem whose ending is hidden until you pull
the right slip. A song passed along the way you would pass a mixtape,
something that has to be pulled out of its sleeve before you hear it.

This is not about nostalgia for its own sake. It is about giving small,
personal moments a shape that matches how much they matter. A coupon for
a favor. A boarding pass to a first date. A jukebox card with a
dedication tucked behind a perforated edge. A telegram that types itself
out letter by letter, the way urgent things used to arrive.

Every format in this app is built around the same idea: the recipient
should have to do something to get to the message. Tear it. Slide it.
Pull it open. That small bit of friction is the point. It turns reading
a message into a moment, not just an act of scrolling past it.

## What it does

Pick a format such as a receipt, a ticket, a telegram, a jukebox card, or
a vinyl sleeve. Fill it with your own words, a memory, a proposal, a
song, a coupon, whatever the moment calls for. Generate a link and send
it. The person on the other end opens something that looks and feels
like a real object, and has to interact with it the way you would
interact with the real thing: tearing a perforated edge to accept an
invitation, sliding a record out of its sleeve to hear a song, pulling a
hidden slip free to read what was written underneath.

There is also a time capsule: a letter that stays sealed until a date you
choose. Until then the server does not send the letter at all, so it
needs the database to be set up.

## Why it is built this way

The whole project leans on a small, reusable core: one shared paper
texture system, one shared tear and reveal interaction, one shared way of
generating a barcode, reused across every format instead of rebuilt each
time. Sharing needs no account. When the database is set up, the content
of an artifact is stored in Supabase and the link carries only its ID, so
anyone who has the link can read it. If saving is unavailable, the content
is carried inside the link itself instead. The goal was always to keep
this light and honest, not heavy with infrastructure it does not need.

## A small hope

If someone opens a Keepsake artifact and pauses for even a second before
tearing it open, the way you pause before opening an actual envelope,
then this did what it was meant to do.
