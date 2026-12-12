# Decision log

One line per real choice or change of course. Times are IST from the commit
history; the long-form reasoning for every decision is in `docs/decisions.md`.

1. **13:08** — I chose three separate processes (two static frontends + FastAPI
   + SQLite) over one app with a customer/ops toggle, because the brief scores
   two apps sharing one backend, and plain HTML keeps the demo install-free.

2. **14:21** — I chose a five-step filing cascade, one question at a time, over
   a single long form, because the person filing is in a car park with one hand
   free and a long form hides what actually matters.

3. **15:03** — I chose a dense queue that defaults to "waiting on ops", oldest
   first, over a status board, because an ops person is working out who is
   waiting on them, not admiring the pipeline.

4. **15:10** — I chose to store the triage result on the claim (plus a single
   events table) rather than recompute on read, because ops must still be able
   to see why the engine decided something after the code changes.

5. **16:30** — I chose a deterministic rules engine with no LLM in it over an
   LLM-driven triage, because Level 2 is scored on unseen claims and money, and
   every decision has to be explainable in one line.

6. **16:46** — I chose a name-only demo login that returns every policy and
   claim for that name over policy-number + registration lookup, because it
   removes two lookups at the worst moment and makes the portfolio visible.

7. **16:56** — I changed course on theft: choosing Theft now jumps straight to
   one payout screen carrying the four theft documents and the declarations,
   because the money question is the only question a theft customer has, and
   the garage/estimate steps are meaningless without a car.

8. **17:09** — I chose ops-verified declarations layered on top of triage over
   making triage wait for a human, because the engine has to stay correct and
   instant on unseen claims while a person still signs off the three
   statements.
