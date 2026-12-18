<p align="center">
  <img src="web/public/ember.webp" width="118" alt="Ember, a little flame resting inside a lantern">
</p>

<h1 align="center">Quiet Lantern</h1>
<p align="center"><em>Different goals. One shared clock.</em><br>
A tiny focus room for one to four people, made by <strong>AlirioAngelDEV</strong>.</p>

<p align="center"><a href="#start">Start locally</a>　·　<a href="#privacy">Privacy</a>　·　<a href="#español">Español</a>　·　<a href="#behind-the-lantern">Behind the lantern</a></p>

![A small flame against a mountain sunset. Quiet Lantern in Spanish.](web/media/landing.png)

## Start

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
| A gentle cue | Choose soft piano, rain, a fireplace or night forest. Mute everything with one button. |
| A way back into the work | Open the journal, jot down the next step, and back it up as JSON. |

![A two-person demonstration with example names and goals, not customer data](web/media/room.png)

### What works locally

One Node process keeps deadlines and seats in memory. Tabs refresh the room about every 1.5 seconds and interpolate the countdown. Explicitly leaving hands control to the next seat. Closing a tab is not the same as leaving: reload in that tab to recover a seat. If the host disappears, create another room. Inactive rooms expire after four hours. A restart clears the rooms.

**This preview is not a public service.** A loopback link cannot reach a phone. WhatsApp is hidden on loopback; QR codes encode that same local address. For real invitations, all devices need a reachable shared origin. Before a public pilot, review HTTPS, abuse limits, host recovery, capacity and logging. Use a single process unless room state is moved to shared storage.

### Privacy

- A room link grants access to the names and goals shared there. Send it only to trusted people. The invitation is not the host control key.
- The room server receives aliases, goals and timer actions, including in solo mode. No database or analytics service. The browser keeps a per-tab seat key and stores the journal locally for this browser profile and origin.
- A completed focus observed by a participant is recorded locally. A break, pause or reset is not a completion. This is not a background history service: missed sessions may not be recovered.
- The return note never goes into the room. Export before clearing site data. Import merges entries by ID and asks before replacing the note. Backups are plain text. Anyone using the same browser profile can see the journal.
- WhatsApp opens only on user action. The invite text and link are passed to WhatsApp when opened.

## Español

**Metas distintas. Un mismo reloj.** Descarga y extrae el proyecto. Con Node.js 24 instalado, abre **QuietLantern.cmd** o ejecuta `node web/server.js`. Entra en [la página local](http://127.0.0.1:4173). No se necesitan cuentas ni claves.

Puedes empezar a solas o compartir una sala con tres personas más. Prueba la invitación en una ventana privada del mismo equipo. Para entrar desde otro dispositivo se necesita un servidor accesible para ambos. No se ha publicado una instancia pública.

Tu nombre y tu objetivo se comparten con quienes entren a la sala. El diario y el punto de retorno se guardan en este navegador. Exporta una copia antes de borrar sus datos. Usa **Salir** para liberar tu lugar y ceder el control.

## Behind the lantern

Quiet Lantern began with two people trying to work side by side without interrupting each other. Ember tells time through gestures rather than notifications. The landscape is drawn in Canvas, and the soundscape uses original synthesized audio. The illustrations and animation system come from the original Ember desktop project.

- [Room lifecycle and clock](web/server.js) · [Animation direction](web/public/director.js) · [Journal](web/public/journal.js)
- [QR code notices](web/vendor/NOTICE.txt) · [Apache 2.0 text](web/vendor/LICENSE-APACHE)
- Test from the project root: `node --test web/test/*.test.js`.

**Preview status:** screenshots show example sessions, not testimonials. No user counts are claimed. This repository does not include a public deployment or a license grant for the original artwork.
