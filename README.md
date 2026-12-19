<p align="center">
  <img src="web/public/ember.webp" width="118" alt="Ember, a little flame resting inside a lantern">
</p>

<h1 align="center">Quiet Lantern</h1>
<p align="center"><em>Different goals. One shared clock.</em><br>
A tiny focus room for one to four people, made by <strong>AlirioAngelDEV</strong>.</p>

<p align="center"><a href="https://quiet-lantern-zeta.vercel.app"><strong>Open Quiet Lantern</strong></a>　·　<a href="https://github.com/wiedertv/quiet-lantern/releases/latest/download/QuietLantern-Setup.exe"><strong>↓ Windows (.exe)</strong></a>　·　<a href="#privacy">Privacy</a>　·　<a href="#español">Español</a>　·　<a href="#behind-the-lantern">Behind the lantern</a></p>

![A small flame against a mountain sunset. Quiet Lantern in Spanish.](web/media/landing.png)

## Windows · Descarga directa

**[Instalar Quiet Lantern para Windows x64](https://github.com/wiedertv/quiet-lantern/releases/latest/download/QuietLantern-Setup.exe)** · [Versión portátil sin instalar](https://github.com/wiedertv/quiet-lantern/releases/latest/download/QuietLantern.exe)

Abre el archivo descargado. El instalador crea accesos en el escritorio y en Inicio para tu usuario. No necesitas Node, Rust ni una terminal. Elige la versión portátil si no quieres accesos directos. Ambas usan WebView2 y funcionan sin conexión. Windows puede mostrar un aviso porque la aplicación aún no tiene firma digital.

**[Download the Windows x64 installer](https://github.com/wiedertv/quiet-lantern/releases/latest/download/QuietLantern-Setup.exe)** · [Portable executable](https://github.com/wiedertv/quiet-lantern/releases/latest/download/QuietLantern.exe)

Open the downloaded file. The installer adds desktop and Start menu shortcuts for your account. No programming tools needed. Requires the Microsoft Edge WebView2 runtime. Windows may warn that the publisher is unknown. Uninstall from Windows Settings → Apps; your local journal is retained.

| | Windows | [Web](https://quiet-lantern-zeta.vercel.app) |
|---|---|---|
| Focus together | 1–2 people on one screen | 1–4 people, shared link or QR |
| Planning | Offline daybook | Browser journal |
| Sound | Three piano pieces and three stereo soundscapes | Same six selections |
| Connection | Offline | Online |

The two editions keep separate journals. [Desktop guide](desktop/README.desktop.md) · [Build the installer](windows/README.md) · [Releases & checksums](https://github.com/wiedertv/quiet-lantern/releases)

## Run the web app locally

This section is for developers. For everyday use, open the web app or download the Windows installer above.

Use Node.js 24. No package install, API keys, sign-in or build step.

**Windows:** extract the ZIP, double-click **QuietLantern.cmd**, and open the address shown. Keep the terminal open while you focus. Close it to stop the server.

**Any supported system:** from the project root, run:

```sh
node web/server.js
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). Pick **ES / EN** to change languages. Create a room and open the invitation in a private window on the same computer to try both roles.

| When you need… | Try this |
|---|---|
| A small start | Choose a 10, 15, 25 or 45 minute focus. Set a 5 or 10 minute break. |
| Company without conversation | Invite up to three friends. Put one goal on each seat. The first person controls the clock. |
| A gentle cue | Choose Moonlight, First light, Autumn letter, light rain, embers or a forest at dusk. Mute everything with one button. |
| A way back into the work | Open the journal, jot down the next step, and back it up as JSON. |

![A two-person demonstration with example names and goals, not customer data](web/media/room.png)

### How the shared clock works

The host sets the pace; **Leave** hands control to the next seat. Closing a tab is not the same as leaving. Keep the host tab available. If everyone loses the link, start a new room.

- **Local:** one Node process, in-memory rooms. A loopback link only works on that computer.
- **Hosted:** Node functions in one region use private Vercel Blob snapshots with conditional writes. The room key travels in the URL fragment. A different private seat key stays in session storage. Invitations do not contain host controls.
- Clocks interpolate locally. Shared rooms refresh about every eight seconds while visible; hidden tabs refresh less often. This is a small, free pilot, not real-time messaging. A server outage, client sleep or exhausted free quota can delay updates and alarms.

### Privacy

Share invitations only with people you trust. Anyone with the link may join and see the room's names and goals. Do not enter sensitive data. The room server processes aliases, goals and timer actions even when focusing alone. Hosted rooms expire after four inactive hours and use a one-day storage TTL from the last write. The last person leaving replaces the snapshot with a closed marker.

The journal and return note stay in this browser profile. Export before clearing site data. A backup is plain text. A person using the same profile can read it. Only a completed focus observed by a participant is added, never a pause, reset or break. Missed intervals may not be recovered.

The hosted site uses Vercel Web Analytics for page views, without room identifiers. Optional product counts are separate. No names, goals, notes, room IDs or seat keys go into usage totals. WhatsApp only receives the invitation when you open its link.

### Run your own hosted instance

1. Deploy this repository as an Other project on Vercel, using Node 24. The static build copies only client assets to `dist`.
2. Connect a **private** Vercel Blob store for production with `BLOB_READ_WRITE_TOKEN`. Never put that value in client code or the repository. Enable Web Analytics and deploy.
3. Check `/api/health` for connectivity. A daily Vercel cron checks the same route. Review status codes, latency and logs in Observability. There is no external alert subscription.
4. For the private report, run `vercel env run -e production -- node report.js` from the linked project after `npm ci`. On Windows PowerShell, use `vercel.cmd`. You can also view `usage/daily.json` in the private store when counts exist.

Counts are daily UTC **estimates**, not customers. With optional measurement enabled at creation, `rooms` includes solo starts, `shared` counts rooms that reached two seats once, `rounds` counts observed completed focus intervals once per room, and `minutes` is clock time, not person-minutes. A consenting browser reports `first` or `returning` on its first entry of the UTC day using a locally stored date, not a persistent tracking ID. Cleared storage, different profiles, concurrent tabs, missing consent or failed writes affect these totals. The report shows the last 30 recorded days; the store keeps at most 90 daily rows, expiring 90 days after its last update.

## Español

**Metas distintas. Un mismo reloj.** [Descarga el instalador](https://github.com/wiedertv/quiet-lantern/releases/latest/download/QuietLantern-Setup.exe) para trabajar sin conexión o [abre la web](https://quiet-lantern-zeta.vercel.app) para invitar a personas desde otros equipos. No se necesitan cuentas ni claves.

Puedes empezar a solas o compartir una sala con tres personas más. Las invitaciones se crean en la web.

Tu nombre y tu objetivo se comparten con quienes entren a la sala. El diario y el punto de retorno se guardan en este navegador. Exporta una copia antes de borrar sus datos. Usa **Salir** para liberar tu lugar y ceder el control.

## Behind the lantern

Quiet Lantern began with two people trying to work side by side without interrupting each other. Ember tells time through gestures rather than notifications. The landscape is drawn in Canvas, and the soundscape uses original piano scores and stereo loops synthesized from scratch. See [the sound recipe](tools/render_sounds.py). The illustrations and animation system come from the original Ember desktop project.

- [Room lifecycle and clock](web/server.js) · [Animation direction](web/public/director.js) · [Journal](web/public/journal.js)
- [QR code notices](web/vendor/NOTICE.txt) · [Apache 2.0 text](web/vendor/LICENSE-APACHE)
- Test from the project root: `node --test web/test/*.test.js`.

Screenshots use example participants, not testimonials. No user counts are claimed. The original artwork is not licensed for redistribution.
