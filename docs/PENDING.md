# What is still to do

As of 29 December 2026. Stages 1 to 5 are finished and live. The full plan is in [PLAN.md](PLAN.md). Each stage starts only after the owner says so, and is published only after approval.

| Stage | State |
|---|---|
| 1. Feel, 2. The hunt, 3. Online, 4. The valley | Done |
| 5. Voices and music | Done, except the spoken voices and new menu and boss music |
| **6. Progress** | **Next** |
| **7. Finish** | After stage 6 |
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
- [ ] Experience for traces, kills, banishing, bounties and getting out
- [ ] Account level, which opens weapons and tools step by step
- [ ] Hunter level, which is lost when that hunter dies
- [ ] After a hunt, show what was earned and what is next

**Traits**
- [ ] A first set of about 10 to 15, with our own names and icons. Examples: quieter reload, faster bandage, longer running, better sight of traces
- [ ] Trait points from hunter levels, and a page to choose them
- [ ] The rules of the traits run on the server too, so nobody can cheat with them
- [ ] Balance: a trait helps, but never decides a fight alone

**Saved equipment**
- [ ] Save a few sets of guns, tools and rounds, and buy a whole set with one tap
- [ ] Clear message when a set costs more than the player has

**Protection for beginners**
- [ ] Until account level 5, a dead hunter and their gear are not lost

**Leaderboard**
- [ ] Bounties, kills, deaths and headshots, for all time and for the week
- [ ] Only hunts decided by the server count. Guests can look, but need Google sign-in to be listed
- [ ] Each player sees their own place. Only the hunter name is shown, never the mail address

**Saving**
- [ ] Levels, traits and sets are kept with the account and survive signing out
- [ ] Players from before stage 6 keep their money, hunters and record

**Done when:** all tests pass, an online hunt gives levels correctly, an old account is moved over safely, and the pages fit a phone at 568 x 320.

## Stage 7: Finish

**Language**
- [ ] Choose Sinhala or English in the settings, for every screen, not only the main ones
- [ ] **Owner:** read through all Sinhala text

**Menus**
- [ ] One last pass: only what is needed, the same look everywhere
- [ ] A short first hunt that teaches the controls

**Phones and tablets**
- [ ] Touch buttons that can be moved and resized
- [ ] Aim help for touch, and a choice to meet only the same kind of device
- [ ] **Owner:** play on a real phone and tablet. Emulated sizes are checked here, but they do not show heat, speed or feel

**Speed**
- [ ] Shorter loading. It takes about 25 to 30 seconds on the test computer
- [ ] Fewer draw calls. One open view on high quality was measured at about 540, the target is 350
- [ ] Measure frame times on low, medium and high against section 10 of the plan
- [ ] Watch memory during a full 45-minute hunt

**Safety and cost**
- [ ] Security check of the server: sign-in, money, loot, levels, too many requests
- [ ] Look at the real Cloudflare usage. The free plan is enough for about 12 full bounty hunts of six players a day

**Public release**
- [ ] **Owner:** finish the Google sign-in page (*Branding*, then *Publish app* under *Audience*)
- [ ] Check the privacy page against what is really saved
- [ ] List of credits and licences for sounds, textures and code
- [ ] A test with real friends: duo, trio, team voice, raising, looting
- [ ] Short trailer and pictures

**Done when:** a new player can open the address on a phone or computer, understand the game without help, and finish a hunt.

## Later

- [ ] **Mohini:** calls with false voices, poisons, disappears. Her cry gives her place away. Fire hurts her most
- [ ] **Kalu Kumaraya:** steps between shadows and puts out lights. Lamps hold him still. Bleeding hurts him most
- [ ] 12 players in a match. Costs about twice as much server use as 6
- [ ] Seasons and ranks
