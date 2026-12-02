# Tebyan on Cloudflare (hosted copy for sharing)

**Live:** https://tebyan-haac.abdalrhmankurdi12.workers.dev

This is a hosted copy of the stage build, for sending a link to judges or the team. **The stage demo does not use it.** On stage, Tebyan runs offline on 127.0.0.1 (see `../RUNBOOK.md`), as the brief requires.

## What is the same
- The console (`../console`), served unchanged.
- Tebyan's server code (`../src`), running unchanged: the engine, the HL7 messages and their validation, the ACKs, the ledgers, the network, the log.
- The scripted call gives exactly the numbers in `../tests/lock.json`, run after run. This was checked on the live URL on 1/12/2026 with a 15-step end-to-end check, including the feed cut, `/reset`, and a second run as S002.

## What differs, and why
- **Each visitor has their own simulation.** A Durable Object is chosen by a random session cookie, so one visitor's reset or feed cut never touches another.
- **No disk and no sockets on Cloudflare.**
  - `node:fs`, `node:net` and `node:http` are replaced by the in-memory stand-ins in `shims/`, through the `alias` setting in `wrangler.jsonc`.
  - The MLLP hop still frames, deframes, validates and ACKs every message, but through an in-memory pipe inside the visitor's Durable Object.
  - The "files" live in memory: when Cloudflare evicts an idle simulation, the next visit starts a fresh morning, like `/reset`.
- **No timing.** Cloudflare freezes clocks while code runs, so the console leaves «خلال … ms» out there.
- **Not indexed.** Every response carries `X-Robots-Tag: noindex, nofollow`, and the link is only for people you send it to.

## Deploy again
```powershell
cd $HOME\Desktop\tebyan\cloudflare
```
```powershell
npx wrangler deploy
```
It uploads the console and the server code from this folder's parents. Test locally first with `npx wrangler dev`.

## Take it down
```powershell
npx wrangler delete --name tebyan-haac
```
