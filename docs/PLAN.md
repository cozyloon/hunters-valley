# Hunters Valley (දඩයක්කරුවන්ගේ මිටියාවත): plan

Written 29 December 2026, before any code. All numbers are starting values and will be tuned.

**The idea.** A tense first-person hunt in the browser. Small teams enter a cursed Sri Lankan valley in 1896, follow clues, kill a demon, banish it, and try to escape with the bounty while other teams hunt them.

**Inspired by Hunt: Showdown, not a copy.** We use the same kind of rules, pace and menu layout. Names, story, monsters, maps, art, logo, sounds and text are our own. Rules of play are fine to share between games. Copying their art, names or screens could get the game taken down.

## 1. Name

| Name | Sinhala | Meaning |
|---|---|---|
| **Hunters Valley** (recommended) | දඩයක්කරුවන්ගේ මිටියාවත | Graveyard hunt. It fits the main boss, Mahasohona |
| Yak Dadayama | යක් දඩයම | Demon hunt. English readers may think of the animal |
| Mala Dadayama | මළ දඩයම | Hunt of the dead |
| Zombi Dadayama | සොම්බි දඩයම | Zombie hunt. The clearest, but the plainest |

A quick web search found no game with the first three names or "Zombie Dadayama". That is not a trademark check. Please check the Sinhala spelling, here and in the game: you know the language better than I do.

## 2. One match

1. **Enter.** Teams start at different edges of the map.
2. **Track.** Hold Demon Sight to see clues glow blue. Each clue shrinks the search area. Three clues show the lair.
3. **Fight the boss** in its lair. Noise tells other teams where you are.
4. **Banish it.** This takes 2 minutes and shows on everybody's map, so other teams come.
5. **Take the bounty.** Carriers are marked for others in Demon Sight, and get 5 seconds of seeing nearby enemies.
6. **Escape.** Stand at an exit for 20 seconds with no enemy close.

A match lasts up to 15 minutes. You can leave at any exit without the bounty and keep what you found.

## 3. Hunt mechanics and our version

I know Hunt's rules in general, but its wiki refused automatic reading, so its current exact numbers are not confirmed. The numbers below are ours.

| Mechanic | Our version | Stage |
|---|---|---|
| First-person gunplay | Slow, heavy 1890s guns with bullet travel time | 1 |
| Sound as information | Every step, shot, crow and broken glass is heard from its direction | 1 |
| Health in bars | 150 health in bars of 25 and 50. An empty bar does not refill by itself | 1 |
| Stamina | Used by melee and sprinting | 1 |
| Demon Sight | Grey world, blue clues, orange boss, marked bounty carriers | 2 |
| Bleeding, burning, poison | Each has its own cure | 2 |
| Clues, boss, banish, bounty, exits | As in section 2 | 2 |
| Down and revive | A teammate can revive you, but you lose one bar | 3 |
| Solo, duo, trio | Solo players can revive themselves once | 3 |
| Shooting through wood | Thin walls let bullets through with less damage | 4 |
| Sound traps | Crows, dogs, broken glass, hanging tins | 4 |
| Traits | Small skills bought with points, for example a quieter reload | 6 |
| Hunter death | A dead hunter and their gear are lost. New players are protected until level 5 | 6 |
| Account level | Unlocks weapons and tools | 6 |

## 4. Enemies

| Enemy | What it does |
|---|---|
| Walking dead | Slow villagers. Some carry a knife or a torch |
| Drowned | Wait under water and grab |
| Burning one | Explodes if shot. Use blunt weapons |
| Swarm carrier | Sends poison hornets until killed |
| Iron-ribbed brute | Large and tough. Leeches warn it of you |
| Cursed dogs | Fast packs, usually guarding a yard |

| Boss | From folklore | How it fights | Weakness |
|---|---|---|---|
| **Mahasohona** | Graveyard giant | Charges, slams, throws tombstones | Its head sits backwards. Hit it from behind. Fears fire |
| **Riri Yaka** | Blood demon | Fast, causes bleeding, splits into copies | Only the real one leaves footprints |
| **Mohini** | Woman in white | Calls with false voices, poison, disappears | Her cry gives away her place |
| **Kalu Kumaraya** | Black prince | Steps between shadows, puts out lights | Lamps hold him still |

The first public version has the first two. These come from living beliefs, so I will treat them with respect: no temples, shrines or religious symbols as places to fight.

## 5. Weapons

Hunt's figures below come from player guides that do not agree with each other, so they are only a rough guide. Our guns have our own names.

| Our weapon | Damage | Shots | Seconds between shots | Drop in damage starts at | Compared with |
|---|---|---|---|---|---|
| Lever rifle | 110 | 12 | 1.2 | 40 m | Winfield M1873: 110 |
| Seven-shot carbine | 123 | 7 | 1.3 | 30 m | Own values |
| Bolt rifle | 136 | 5, by clip when empty | 1.8 | 60 m | [Mosin-Nagant](https://huntshowdown.fandom.com/wiki/Mosin-Nagant_M1891): 136, 5 rounds, 1.9 s |
| Single-shot long rifle | 149 | 1 | 4.0 reload | 80 m | Sparks: 149 |
| Army revolver | 91 | 7 | 1.1 | 20 m | Nagant: 91 |
| Break shotgun | 200 in all | 1 | 3.0 reload | 10 m | Romero 77: about 200 |
| Double shotgun | 190 in all | 2 | 0.6 | 8 m | none |
| Hunting bow | 120 | 1 | 2.2 | 25 m | none |

- A headshot kills a hunter within the gun's range. Arms and legs take less damage than the chest.
- Melee: manna knife, axe, hammer.
- Tools: oil lamp, bandage, trap wire, fire bottle, dynamite, decoy stone.

**Kinds of rounds (built in stage 2).** Hard, fast, fire, poison and split rounds, and for the shotgun a single ball or cut nails. Which gun takes which is in `data/shop.json`, what they do is in `data/hunt.json`.

| Demon | Fire | Poison | Bleeding |
|---|---|---|---|
| Mahasohona (built) | Fears it | Nothing | Slow |
| Riri Yaka | Normal | Weak against it | Nothing: it is blood |
| Mohini | Weak against it | Nothing: it is her own | Normal |
| Kalu Kumaraya | Fears light, not heat | Normal | Weak against it |

The last three are our own plan. No reliable table of the original's bosses could be found.

## 6. Map

**Changed on 2026-12-29 by the user: the map and the objectives must be as big as in the original.** It is now 1 x 1 km with 16 places (built in stage 2), drawn in squares so that phones only hold what is near. Matches get longer to suit (about 30 to 45 minutes).

**Sohon Ela valley:** first planned as 360 x 360 m, with nine places: tea factory, railway station, estate bungalow, lagoon village, old cemetery, gem mine, rubber store, kithul distillery and ferry landing.

- Moods: misty dawn, dusk and moonlit night. Fog looks right here and also saves a lot of drawing.
- Starting edges, boss lair and clues change every match.

## 7. Players in a match

**Two ways to hunt (asked for by the user on 2026-12-29), both for 1, 2 or 3 hunters in a team:**

| | Bounty hunt | Bounty clash |
|---|---|---|
| Where | The whole valley | One place and the land around it |
| At the start | Traces lead to the demon | The demon is already dead; its ashes wait to be banished |
| Banishing | 90 seconds | Faster, about 45 |
| Bounties | 2 | 1, and only who carries it has Demon Sight |
| Longest time | About 45 minutes | 15 minutes |
| Ends | Get out through an exit | The same |

**Online play, as asked for on 2026-12-29 (built in stage 3):**

- **How a hunt begins.** Searching shows a clock counting. Then "Hunt found", and everybody loads the valley. Whoever is ready waits, able to look round but not to move, and sees how many are still loading. When all are in, 3, 2, 1 is counted and everybody can move at the same moment. If somebody's connection is bad, the wait ends after a time limit (45 seconds) and the hunt starts without them; they may still come in for another 60 seconds. A full hunt of six starts at once, two or more teams after 20 seconds, and one team that nobody came to meet after 30. A player who searches alone keeps waiting, and can stop and hunt alone instead. The server keeps the clock. The original publishes no numbers for its waiting time, so ours are our own.
- **Where a hunter is hit counts.** Head, chest, belly, arms and legs each take a different share, and the hit areas follow the body: standing, crouching, climbing. The values are looked up when this is built, and the server decides every hit.
- **Killed by another hunter:** a screen shows who did it: their hunter, name, gun, kind of round, distance and where it hit. From there: watch a living teammate, or leave. Nobody can ever watch another team. Alone, it leads back to the lobby.
- **Other hunters are heard** by the rules in `js/rules/ears.js` (built and tested in stage 2): shots up to 420 m, running 48 m, walking 30 m, loading 24 m, crouching 7 m; less through walls. The original has never published its distances, so these are ours.

- **Bounties are seen by all.** While the boss is banished the map shows a growing scorch mark, black when it is over. Lightning keeps striking on the map near whoever carries a bounty, and Dark Sight shows it too. A bounty gives five seconds of stronger sight, used only while looking, that shows other hunters within 125 m. The mark at the left blinks red when another hunter is near (rules `seen`, `mark`, `bolts` in `js/rules/hunt.js`, tested with two hunters; it needs online play to be seen).
- **Leaving.** 25 seconds at a boat or a horse cart. An enemy hunter in the exit stops the clock; the horse screams or the boat blows its horn when one comes near. Each hunter leaves alone; teammates outside stay in the hunt.

The clash column follows the original's own announcement of October 2024 (15 minutes, one place, one bounty, faster banishing, teams of up to three). How many players it holds was not stated. The bounty hunt wiki page could not be read. Our mode names are plain words and can still change. Both can be played online or alone. In ours six hunters fit in a clash as well.

| | Hunters | Teams |
|---|---|---|
| Now | 6 solo or duo, 12 trio | 6 solo, 3 duos or 4 trios |
| Later, if phones and the free plan allow | 12 | 12 solo, 6 duos or 4 trios |

Hunt uses 12. The rules will be written for 12 from the start, so this is only a setting. **Bot hunters** fill empty places, because there will be few players at first. They are marked as bots.

Ways to play: Find hunt, team by code or link, custom hunt, training, and solo or team against monsters only.

## 8. Menu and screens

Same feel: dark, worn, candle-lit, with your hunters standing in the scene.

- **Lobby:** team in the middle, mission and map on the right, big start button
- **Hunters:** roster, traits, health bars
- **Arsenal:** weapons, tools, saved loadouts
- **Book of demons:** each monster, its lore and weaknesses
- **Account, leaderboard, settings**
- **In the hunt:** almost empty screen. Health, stamina, ammunition and tools only

Sinhala and English text. Phone landscape is designed first, at 568 x 320.

## 9. Graphics: what is realistic

Hunt runs on a large PC engine with gigabytes of scanned art. A browser game that also runs on phones **cannot look the same**. What we can match is the mood: fog, low sun, lamplight, silhouettes, wet ground and worn wood.

- Three levels, chosen automatically and adjusted during play, reused from Stormfist.
- Trees, grass and props are drawn in groups (instancing), with simpler shapes further away.
- Few real shadow lights. Other light is baked or faked.
- Fairness: fog distance, grass that hides players and hit areas are the same on every level.
- Stormfist made all art in code. Here I suggest also using free CC0 textures, models and recorded walking movement. They look better and cost less work. I will show you the list and ask before downloading.

## 10. Performance targets

| | Phone (low) | Computer (high) |
|---|---|---|
| Frame rate, mid-range device | 30 or more, 60 where possible | 60 |
| Slowest 1% of frames | under 66 ms | under 33 ms |
| Draw calls | 120 | 350 |
| Triangles | 180,000 | 1,000,000 |
| Pixels drawn | 0.95 million | 3.2 million |
| Monsters moving near you | 12 | 25 |
| Memory | under 350 MB | under 800 MB |
| Download before playing | 8 MB | 15 MB |

Your own shot must show within 50 ms, and the game must be playable at 150 ms delay. I measure at every stage and report real numbers. I can't test real phones here, so I will need you for that.

## 11. Technology

| Part | From Stormfist | New |
|---|---|---|
| Three.js, no build step | Yes | |
| Quality control, input, settings, loading screen | Yes, adapted | First-person camera, shooting on touch |
| Cloudflare Worker, Durable Objects, SQLite | Yes, same pattern in its own Worker | |
| Rooms, queue, teams, online count | Yes | Up to 12 players |
| Accounts, Google sign-in, flags, leaderboard | Yes | Hunters and gear |
| Team voice (`voice.js`) | Yes, for 2 and 3 players | |
| Rollback | No, too heavy for 12 players and monsters | Own movement is predicted, others are smoothed, and the server rewinds to check shots |
| Shooting, monsters, bosses | | All new |

- The server decides hits, health and rewards.
- It only sends enemies who are near enough to be seen or heard. This saves data and stops most see-through-wall cheats.
- Team voice is for teammates only, in the lobby and in the hunt. The microphone starts off, the speaker on. It is free, with no relay, so it may not connect on some mobile networks.

## 12. Running cost

Cloudflare's free plan gives 100,000 requests and 13,000 GB-seconds a day. Incoming game messages count as one request per 20, and outgoing ones are free. Cloudflare's page does not clearly say the 20 to 1 rule covers the free plan, so the bill of the first weeks has to show it.

Measured in stage 3 on this computer with six players: 10 messages a second from each and about 6 to 8 kB a second to each. The server needs under a tenth of a second of computing for each second of play. A full 45-minute bounty hunt of six therefore costs about 8,100 requests and 340 GB-seconds, so about 12 of them fit in a free day, or about 35 clashes of 15 minutes. Waiting in the lobby costs almost nothing.

My estimate for a 15-minute match, with 10 messages a second from each player:

| Players | Requests a match | Free matches a day |
|---|---|---|
| 6 | about 2,700 | about 35 |
| 12 | about 5,400 | about 18 |

- This leaves nothing for menus and queues, so the real number is a little lower.
- **It is shared with everything else in the same Cloudflare account,** including Stormfist and Riders' Diary.
- If the limit is reached, online play stops until midnight UTC. Monster hunts alone would run in the browser and keep working.
- The paid plan starts at 5 US dollars a month. Not needed at first.

## 13. Sound with ElevenLabs

- Sinhala is listed for their v4 voices, but not for v3. We should try two or three lines before making all of them.
- Everything is made **once** and saved as files. The game never calls ElevenLabs, so players cost nothing and no secret key is needed.

| Plan | Credits a month | Use |
|---|---|---|
| Free | 10,000 | Non-commercial, with credit to ElevenLabs |
| Starter, 6 US dollars (first month 1) | 30,000 | Commercial use allowed |

Known prices: a sound effect is 200 credits and music is about 900 a minute. Speech I assume at about 1 credit a letter.

**A plan that fits the free 10,000:**

| What | Credits |
|---|---|
| Menu and boss music, 3 minutes | 2,700 |
| 15 hard sounds, such as monster cries | 3,000 |
| Hunter and story lines, about 3,500 letters | 3,500 |
| Left for retries | 800 |

- Retries are tight, so it may take two months of free credits.
- Guns, steps, weather and the rest are made in code, as in Stormfist. No constant wind sound.
- If you want to earn money from the game, use Starter for the month we make the sounds.
- Their music rules for free plans in games still need checking before we publish.
- **You would need to:** make the account and sign in yourself. Please use a personal account, not your work one.

## 14. Stages

You approve each stage before the next one starts.

| Stage | What you can play at the end |
|---|---|
| **1. Feel** | One place (the cemetery and its yard), first-person movement, two guns, a knife, walking dead, directional sound. Computer and touch. **This decides if the game is worth building** |
| **2. The hunt** | Clues, Demon Sight, Mahasohona, banish, bounty and exits. A full solo hunt. Added on request: the full 1 km valley, climbing over fences and through windows, ladders, money, hired hunters, six guns, recoil, powder smoke, and a book of the dead |
| **3. Online** | Hunters online now (done in stage 1). When a hunter dies, the camera follows living teammates; alone, back to the lobby (done). Bounty hunt and bounty clash. A lobby for 1, 2 or 3. Up to 6 players, revive, team voice, find hunt, codes. Real cost measured |
| **4. The valley** | The other monsters (drowned, burning one, swarm carrier, iron-ribbed brute, dogs), the remaining weapons and tools, traps, bot hunters |
| **5. Voices and music** | Riri Yaka, story lines in Sinhala and English on the screen, its sounds, ends with their own music. Added on request: searching fallen enemies and taking their guns, faster running with the blade, Demon Sight while running, the demon on the clash map. Spoken lines wait for the owner's ElevenLabs account: `tools/speak.mjs` makes them |
| **6. Progress** | Traits, levels, saved equipment, leaderboard. Money moves to the server in stage 3 |
| **7. Finish** | Menus, Sinhala and English, phones and tablets, speed, public release |
| **Later** | Mohini and Kalu Kumaraya (built), 12 players in solo and duo, seasons, ranks |

**To keep the building cost down:** reuse Stormfist code, one map, two bosses at first, and short tests during a stage with the full tests at the end. You can stop after any stage and still have something that works.

## 15. Biggest risks

1. **Size.** This is much bigger than Stormfist. Trying to build it all at once would use up the budget with nothing finished.
2. **Shooting on a phone.** It is hard to make fair against a mouse. We need aim help and the option to meet only the same device.
3. **Phone speed.** A large map with monsters is the heaviest thing we have built.
4. **Few players.** Bots and monster-only hunts must be fun by themselves.
5. **Animation.** First-person hands and monsters look stiff without recorded movement.
6. **Hidden information.** Browser games can be changed by players. The server limits what each one receives, but cannot stop aim cheats.

## 16. Sources

- [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- [ElevenLabs models](https://elevenlabs.io/docs/overview/models), [pricing](https://elevenlabs.io/pricing), [music](https://elevenlabs.io/docs/overview/capabilities/music), [sound effects](https://elevenlabs.io/docs/overview/capabilities/sound-effects), [billing](https://elevenlabs.io/docs/overview/administration/billing.mdx)
- Weapon figures: [Gamers Decide](https://gamersdecide.com/articles/hunt-showdown-weapons-guide), [Hunt: Showdown Wiki](https://huntshowdown.fandom.com/wiki/Weapons) (seen in search results only)
- Bounty clash: [announcement](https://huntshowdown.com/news/bounty-clash)
- Folklore: [Demons of Sri Lanka](https://en.wikipedia.org/wiki/Demons_of_Sri_Lanka), [Maha Sona](https://en.wikipedia.org/wiki/Maha_Sona)
