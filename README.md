# Ogats!

[Play Ogats!](https://getplinthapp.github.io/ogats/) and choose **Install**. On iPhone or iPad, open the site in Safari, tap Share, then Add to Home Screen. Once the initial download finishes, Practice works offline with all six planets and music. Online rooms still require connectivity. Close all game tabs and standalone windows between versions to let an updated service worker activate.

To check installation and offline launch after building, run `node pwa.test.mjs` with Playwright Chromium installed. Pass the full Pages URL as the first argument to check the hosted version.

Run with Node 22.12+ and npm. Use `npm ci` then `npm run dev -- --host 0.0.0.0`. Open the localhost URL on the computer or the Network URL on a phone on the same Wi-Fi. The dev server introduces peers through its existing Vite socket. Game data travels over WebRTC. Copied localhost invites use the LAN address. Allow local network access when prompted.

**Play Now** starts a public six-seat match with AI filling open slots. During the opening countdown a solo host can join an older advertised match after a seat is confirmed. A game already in progress can accept newcomers into live AI seats. There is no central queue, regional filtering or skill ranking. The dev server pairs clients connected to that server. The Pages build uses public peer discovery. Use a nickname you are comfortable sharing with strangers.

**Host** starts a private lobby with AI fill, selectable difficulty and room size. Start immediately or share the code. **Join** can take over an AI seat even after the hunt begins. The seat keeps its role and location, but points reset. If all seats are human, the newcomer waits for an opening. Click the live player count to inspect the roster, AI personalities and room code. Keep the host tab visible.

**Practice offline** lets you choose either role against four bots without peer discovery. Practice seekers get a short three-second countdown. In regular games the introduction lasts three seconds, followed by 15 seconds of hiding. After the ten-second results screen a new round starts automatically. Humans rotate through the seeker role, with occasional bot turns. A struggling host may reduce the bot count between rounds.

**My fox** opens from the level button on the main screen. Completed rounds earn XP, awards and badges. Every 100 XP gains a level. Select unlocked colors and accessories here. Progress is stored per browser origin. Localhost, a LAN address and GitHub Pages each have separate saves.

Move with WASD or the arrow keys. Directions are relative to the screen in both views. Aim with the mouse independently of movement and click to fire or bonk. Use Space to jump, E to blend or pulse, Shift to dash in the movement direction and F to taunt.

While disguised, drag the planet with a mouse or finger to look around without moving. A drag in close view switches to planet view. Press **R** or tap **Recenter** to return. Moving, jumping or revealing restores the normal camera. On touchscreens the visible joystick remains available while disguised.

On touchscreens, use the left stick or drag from the lower-left part of the screen to place a floating stick. Small thumb movements inside the eight-pixel dead zone will not move your character. Tap the planet to shoot or hold the attack button, drag in an aiming direction and release. You can steer with your other thumb while aiming. Stand still for two seconds before blending. A dash, jump or movement reveals you. As a ghost, E shakes a nearby tree, Shift creates fake tracks and click lights up an area.

## Acorn Cannon and Bonker

Point at a target or press and hold on the planet to preview the dotted trajectory, then release to attack. Tapping Fire without dragging uses your current facing direction. Acorns follow the sphere for 9 units at 16 units per second. Three shots fit in the magazine, one returns every 4 seconds, and shots have a 0.6-second cooldown. The first prop hit breaks. A disguised hider loses the disguise and is stunned for 0.65 seconds, giving the shooter a 1.6-second speed boost. A hit on an exposed hider catches them.

An aimed target within 2.95 units automatically selects the Bonker. Its swing takes 0.4 seconds and can catch through a disguise. No ammunition is needed. Attacks are spaced at least 1.05 seconds apart after a swing. Hiders dash at speed 11 for about 0.3 seconds on an eight-second cooldown.

## Bot match checks

Hosts can choose Tuned or Original prop counts. Both use one seeker in 2–6 player matches and two in 7–8. Seeker wins in 100 standard bot rounds per planet and room size are below. Downtown uses 29 cover objects for four players on Tuned. All six maps share attack ranges and cooldowns.

| Planet | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Blossom Brook |54|52|45|46|54|54|53|358|
| Sunset Mesa |51|48|53|50|50|47|46|345|
| Frostlight |47|39|41|48|48|53|46|322|
| Recess Rumble |45|44|42|45|43|51|47|317|
| Downtown Dash |51|42|52|53|47|49|49|343|
| Barangay Bash |50|52|45|53|50|53|50|353|

For each map ID from 0 through 5, combine `npm run balance -- 50 42 tuned normal 0` and `npm run balance -- 50 93 tuned normal 0`, replacing the final argument with the ID. Append minimum and maximum room sizes to isolate a matchup. The simulator uses the game's 60 Hz host rules with AI inputs. It excludes human strategy, graphics and network lag. A separate validation run for four-player Downtown with seed 902 gave 129 seeker wins in 250 rounds.

With the dev server running, `SHOOT=desktop npm run test:lan` and `SHOOT=phone npm run test:lan` check mouse and emulated touch shots over local WebRTC and wait for reloading.

## Multiplayer limits

The host simulates the game. Same-origin tabs can use BroadcastChannel. On GitHub Pages, separate devices use Trystero, public Nostr signaling and WebRTC ICE discovery. Practice doesn't join the network. There is no dedicated game server or TURN fallback. Friends may forward messages one hop when direct connections fail. Peers need at least one working path into the room. The room code is for casual play with trusted friends. Peers receive the game state including hidden locations.

Host migration uses the latest snapshot and a timeout. AI takes over disconnected seats while at least one human remains. Background timer throttling, network partitions, page refreshes and restrictive NATs can interrupt play. Refreshing creates a new player identity.

## Checks and deployment

- `npm test` runs simulation and camera tests. With Vite running, `npm run test:controls` exercises keyboard, mouse and simultaneous touch input on an unobstructed practice field in Chromium.
- With Vite on port 5173 and Chromium installed via `npx playwright install chromium`, run `npm run test:ui` for desktop, narrow layout and shared-tab checks. Use `npm run test:lan` for a localhost-to-LAN invite or `npm run test:online` for a public discovery smoke test with separate browser contexts.
- `npm run test:party` checks Play Now, a forced round finish, automatic rematch, persisted stats, host migration and late private room joins. `npm run test:party -- --online` exercises public signaling with isolated desktop and mobile browser profiles.
- `npm run build` generates static files in dist with relative asset URLs.
- To publish when ready, push the project to GitHub, select GitHub Actions as the Pages source under Settings → Pages, then manually run **Publish Ogats!** under Actions. No deployment runs on push.

## Camera and performance

**V** or the camera button switches between the whole planet and a close view. Moving and aiming do not turn the camera. The yellow pointer marks you. The circle marks what the mallet currently targets. The opposite side stays hidden. **G** or **Stats** opens the performance monitor.

Use **M** or the motion button to switch between **Full motion** and **Low motion**. The label shows the active mode. The initial setting follows the device preference and manual changes persist in this browser. Low motion centers the globe, limits camera speed during dashes and removes character bobbing. The planet still rolls as you travel.

The simulation targets 60 Hz. Rendering adjusts its pixel ratio under sustained load. Movement uses quantized binary snapshots on an unordered WebRTC channel with no retries, while actions and periodic state updates use reliable messages. Joining clients replay pending movement on top of acknowledged state. Other players are displayed from a 90 ms history. Seeker hit checks can rewind up to 200 ms on the host.

Ping measures the application round trip, with jitter calculated from successive ping differences. Hosts show timing for the first guest. Skipped is the cumulative fraction of incoming movement sequence numbers missed or overtaken, not physical link loss. Traffic totals sent and received WebRTC payloads, excluding signaling and transport overhead. Same-browser messages use BroadcastChannel. FPS measures animation callbacks, including the eyes-closed countdown.

Run `IMPAIR=1 npm run test:lan` to add roughly 50 ms per direction and drop every tenth movement packet in the test browsers only. Keep the dev server on port 5173. Public discovery tests use `?online` on localhost.

## Planets and audio

Practice and private hosts can pin any of six planets. Rotate planets and Play Now use a random first map followed by three choices at results. Human votes come first. Bot votes break ties. Jump on striped red trampolines in Recess Rumble or blue subway pads in Downtown Dash. In Barangay Bash, chickens scatter around exposed players. Map events are announced two seconds ahead.

The results screen offers a three-second local replay. Save replay downloads a standalone HTML animation for a browser. It captures only the local camera without audio or chat. Reduced motion skips autoplay.

Use the roster for an invite QR and to star people. Career shows favorites. Rival records compare round scores and are keyed by nickname on the device, so identical names share a record. Hosts can opt into Play Now recruitment for spare seats. Parties stay in their own room. There is no account service or online presence. Chat uses preset messages.

The speaker toggles sound. How to play includes separate music and effects sliders, stored on this device. The game downloads its original audio from the same site after the first interaction. Music changes pace during hiding, hunting, night and the final 20 seconds.

With the dev server running, use `node worlds.mjs` for map and audio checks and `npm run test:party` for replay, voting and host migration. Run `npm run test:six` for two clients and four bots on every planet.

## Reactions and rewards

Hold Q, point to a face and release, or tap the smile button followed by a face. F sends a quick tease. Manual reactions are public and have a three-second cooldown. Automatic hider reactions appear only on hider screens. The peer host distributes game state, so this is a display rule, not protection against modified clients.

Earn 5 career XP once per feat each round. Stay disguised as a seeker approaches within 2.3 units and leaves beyond 4, hold a disguise within 4 units for five seconds, escape a ranged reveal beyond 6 units within ten seconds, move through a near miss, or taunt a seeker from within 4 units. XP is credited at results. Cosmetics and reactions never upgrade weapons or movement. The career panel shows level requirements.
