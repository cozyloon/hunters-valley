# What is still to do

As of 1 January 2027. Stages 1 to 5 are finished. Stage 7 was built before stage 6, as the owner asked. The full plan is in [PLAN.md](PLAN.md). Each stage starts only after the owner says so, and is published only after approval.

| Stage | State |
|---|---|
| 1. Feel, 2. The hunt, 3. Online, 4. The valley | Done |
| 5. Voices and music | Done, except the spoken voices and new menu and boss music |
| **6. Progress** | Levels, saved equipment and protection for beginners are built. Traits and the leaderboard come later |
| **7. Finish** | Built, except the points still open below |
| Later | Ideas, not promised |

## Left over from stage 5

- [ ] **Owner:** make a personal ElevenLabs account and choose a voice
- [ ] Try two or three Sinhala lines first. If they sound wrong, use English voices or leave the lines as text
- [ ] Make the story lines with `tools/speak.mjs` (it lists what is missing) and check their loudness in the game
- [ ] New menu music and boss music. Before publishing, check ElevenLabs' rules for music made on a free plan
- [ ] Credit ElevenLabs in the game if the free plan is used
- [ ] **Owner:** listen to the new sounds and check the Sinhala wording of the story lines

## Stage 6: Progress

Goal: every hunt, won or lost, moves the player forward. Details of the original are looked up again before each part is built.

**Levels**
- [x] Experience for traces, kills, banishing, bounties and getting out
- [x] Account level, which opens weapons and tools step by step
- [x] Hunter level, which is lost when that hunter dies
- [x] After a hunt, show what was earned and what is next

**Traits** (later, when the owner says so)
- [ ] A first set of about 10 to 15, with our own names and icons. Examples: quieter reload, faster bandage, longer running, better sight of traces
- [ ] Trait points from hunter levels, and a page to choose them
- [ ] The rules of the traits run on the server too, so nobody can cheat with them
- [ ] Balance: a trait helps, but never decides a fight alone

**Saved equipment**
- [x] Save a few sets of guns, tools and rounds, and buy a whole set with one tap
- [x] Clear message when a set costs more than the player has

**Protection for beginners**
- [x] Until account level 5, a dead hunter and their gear are not lost

**Leaderboard** (later, when the owner says so)
- [ ] Bounties, kills, deaths and headshots, for all time and for the week
- [ ] Only hunts decided by the server count. Guests can look, but need Google sign-in to be listed
- [ ] Each player sees their own place. Only the hunter name is shown, never the mail address

**Saving**
- [x] Levels and sets are kept with the account and survive signing out
- [x] Players from before stage 6 keep their money, hunters and record

**Done when:** all tests pass, an online hunt gives levels correctly, an old account is moved over safely, and the pages fit a phone at 568 x 320.

## Stage 7: Finish

**Language**
- [x] Choose Sinhala or English in the settings or on the first page, for every screen (`js/tongue.js`, words in `data/si.json`)
- [ ] **Owner:** read through all Sinhala text

**Menus**
- [x] One last pass: only what is needed, the same look everywhere
- [x] Practice in three lessons (`js/lessons.js`)

**Phones and tablets**
- [x] Touch buttons that can be moved and resized
- [x] Aim help for touch, and a choice to meet only the same kind of device
- [ ] **Owner:** play on a real phone and tablet. Emulated sizes are checked here, but they do not show heat, speed or feel

**Speed**
- [x] Shorter loading. In Chrome on the test computer, high quality: first visit about 18 to 24 seconds (before: 21 to 24), later visits about 9 (before: 21 to 24). Later visits are quick once a visit has lasted about a minute
- [x] Fewer draw calls: about 85 to 225 on high (target 350), about 60 to 180 on low. Low is still above the phone target of 120 in the villages, about 120 elsewhere
- [x] Faster pictures. Test laptop on battery (Intel Iris Xe), pictures a second before and after: automatic 35 and 60, low 49 and 60, medium 26 and 47, high 21 and 32
- [x] High quality on the test laptop (Intel Iris Xe, 1600 x 900), walking from place to place: 38 pictures a second before, 54 to 56 after; the slowest one in a hundred 37 ms before, 26 ms after
- [ ] **Owner:** see how it runs on a real phone
- [ ] Watch memory during a full 45-minute hunt. Four minutes of game time through many places stayed near 105 to 118 MB

**Safety and cost**
- [x] Security check of the server: sign-in, money, loot, too many requests (300 a minute for one address; money from solo hunts is limited in time). Levels come with stage 6
- [ ] Look at the real Cloudflare usage. The free plan is enough for about 12 full bounty hunts of six players a day

**Public release**
- [ ] **Owner:** finish the Google sign-in page (*Branding*, then *Publish app* under *Audience*)
- [x] Check the privacy page against what is really saved
- [x] List of credits and licences for sounds, textures and code (`credits.html`)
- [ ] A test with real friends: duo, trio, team voice, raising, looting
- [ ] Short trailer and pictures

**Done when:** a new player can open the address on a phone or computer, understand the game without help, and finish a hunt.

## Later

- [x] Spy beetle and fire beetle, lightning and thunder in the rain; day, dusk and rain take turns, and so do the four demons
- [x] Real thunder for near and far strikes, Sinhala village names on the map, wounded horses heard only near them
- [x] "Found a bug?" in Help and in the README, with a form for reports on GitHub
- [x] Loading bar: a groove in old wood that fills with blood and drips (`tools/bar.py`); the mouse turns the view before the first click, music starts as early as the browser allows
- [x] Marks for the team (middle mouse button, own key, pin on phones); the beetle stays within 150 m and drops if it does not turn back
- [x] A beetle that is left lies where it was and has to be fetched; the fire beetle bursts only after holding the button
- [x] Voice to everybody close by (30 m), beside the team voice; the voice buttons on phones react to touch
- [x] Gun ranges after the original game, no more flicker in doorways, the crouch key ends a run
- [x] Guns no longer go through heads, bodies or walls and are drawn in when somebody stands close; the gravestone of Mahasohona is one solid stone that leaves the hands smoothly
- [x] Open doors stop hunters, the dead and bullets; every doorway stays wide enough (`tests/doors.test.mjs`)
- [x] Guns and heavy blows tear the dead apart: bursting or severed heads, lost arms and legs, opened chests, blood; weaker and slower afterwards, the same for everybody online, can be switched off in Settings (`js/torn.js`, `tests/torn.test.mjs`)
- [x] Found on the way: the drowned one vanished when it was wounded in solo play; on low quality all bodies were drawn a picture late every second time
- [x] Fallen hunters can be burnt, put out by a teammate and raised with the bars that are left; warning for the fallen one, railway fusee in the shop, three new steps in the third lesson (`tests/burn.test.mjs`)
- [x] Setting a trap shows the trap itself: springs and jaws, string and pegs, unrolled wire, also seen by others (`settingModel` in `js/traps.js`); it takes 2.2 s instead of 1.3
- [x] Hunters near lean into starts, stops and curves, the hips turn after the chest (`weigh` in `js/figure.js`)
- [x] Feet stand: near hunters and the dead (limping, one leg dragged) put each foot on the real ground and leave it there (`js/feet.js`, checked by `tests/feet.test.mjs`; `?feet=off` shows the old legs)
- [ ] **Owner:** try the voice close by with a friend in the other team, and hear whether it sounds clear
- [ ] 12 players in solo and duo hunts too (trios already hold 12). Costs about twice as much server use as 6
- [ ] Seasons and ranks
- [x] Hands exactly on rifles, revolvers, blades and bows: fingers close round the wood, the first finger is at the trigger, wrists bend as wrists can, also in the menu (tests/grip.test.mjs)
- [x] Hands without a gun: on real rungs of a ladder, round whatever is thrown, winding a bandage, beating out flames (js/empty.js)
- [x] Rings on the water where hunters, zombies, dogs and bosses wade, and a splash when somebody jumps or falls in (js/ripples.js)
- [x] Dogs and bosses stand firmly: steps as long as they really go, the carrying foot or paw stays where it is, also on slopes and in turns, and no foot snaps when they leap, burn or fall (js/tread.js, tests/tread.test.mjs)
- [x] Running stops a reload, and no bullet is lost (`js/rules/hunt.js`)
- [x] Fog that lies on the land, thicker in the hollows, with a glow round the lamps, never inside rooms or in the demon sight (`js/haze.js`; `?haze=off` shows the old mist). On low quality only the plain fog
- [x] Light that comes back from the floor and in through doors and windows, on high quality (`js/bounce.js`)
- [x] Crouched hunters stand still on slopes as well (`js/feet.js`)
- [x] Fewer jerks: the dead share out their search for a way over the steps, new ground is worked out row by row, and a shot no longer starts all its sounds in one picture (`js/rules/space.js`, `js/audio.js`)
- [x] New loading film with six shots (`tools/film`)
- [x] No gun smoke in rain hunts, only the flash and the sparks (`js/fx.js`)
- [x] The fog no longer shows squares and leaves what is near clear: it is worked out for every point of the picture, without a pattern (`js/haze.js`)
- [x] The skin under the arms of the bosses stretches softly when they spread them (`tools/body/armpit.mjs`, run after `shape.mjs`)
- [x] Healing, binding a wound and beating out flames stop the loading, and no bullet is lost (`js/rules/hunt.js`)
- [x] Trees, thickets and rocks no longer blink while somebody walks: the detailed shape goes and the simple one comes leaf by leaf (`SWAP` in `js/place.js`)
- [x] Healing and binding show both hands: the bare left forearm and the right hand winding the bandage; flames are beaten out with both hands (`nurse` in `js/hands.js`)
- [x] Chat in the lobby, with a call for teammates, mute and report (`tests/chat.test.mjs`)
- [ ] **Owner:** read the list of covered words in `server/words.js` and add what is missing
