# Stadium

A building where the street ends (spot `stadium`, `kind: 'stadium'`, drawn by `addStadium` in `city/draw.ts`). Its
stage is a series with its own hub: `journeys.stadium` has `hub: 'Stadium'`, so the lobby (`stadium/Stadium.ts`, one
card per sport with its best stars) is where every sport returns. ◀ in the lobby is `leaveSeries('stadium')`, which
puts the player back at the stadium's door (or in the minigame list, when started from there). The building shows the
average stars of the six sports.

Every sport can be played against the computer (one child, or two: see the end) and pay coins by stars on `win`. Table tennis, martial arts and hockey cannot be lost
(the game ends when the child reaches the goal, stars are `starsFor(misses)`). Football, basketball and baseball can: 3 stars for
a win, 2 for a draw, 1 otherwise. Rules and
numbers that matter are Phaser-free in `stadium/sportsLogic.ts`, `stadium/hoopsLogic.ts` and `stadium/footballLogic.ts` (tested).

| Sport (scene) | Controls | Ends at | A miss is |
|---|---|---|---|
| Football (`Football`): eight a side from above, reached through the league (see below) | PASS / SHOOT buttons; tap a teammate, the goal or the grass | one minute on the clock (stopped while a goal is celebrated) | a goal conceded |
| Table tennis (`TableTennis`): from above; where the ball hits the paddle sets its angle | drag the paddle | 5 points | the opponent's point |
| Martial arts (`Karate`): a free fight with health bars (`act`/`stepFight`): punch, chop or kick at any time (stronger = longer recovery), block when the opponent winds up; their raised guard stops a strike; out of health you get up again; both bow at the end | 👊 🦶 ✋ 🛡️ | opponent out of health | a blow not blocked |
| Hockey (`Hockey`): from above, the stick stays in your half; the rink lies on its side (child on the left), the rules work in rink coordinates | drag the stick | 3 goals | a goal conceded |
| Basketball (`Basketball`): two against two, see below | tap: jump; tap again: throw | one minute on the clock | the other team's basket |
| Baseball (`Baseball`, rules in `baseballLogic.ts`), reached through `BaseballLeague`: three rounds, bat (ring turns green while a swing would hit; hit = one base, perfect = home run), then field: a tap sends the nearest of three fielders under the ring where the fly ball comes down | tap | 6 pitches and 4 fly balls a round, more runs wins | the other side's run |

## Basketball (`hoopsLogic.ts`)

The whole game is a `Court` (four `Hooper`s and a ball) advanced by `step()`; the scene only draws it. Players sway to
and fro by themselves and lean the way they go. A tap (`tap(court, 0)`) makes both of the child's players jump the way
each leans; a second tap in the air is a double jump, and whoever holds the ball throws it at the other basket (less
sure from further away). A loose ball is caught by whoever touches it; an opponent jumping into a held ball knocks it
loose. A throw from the far half is worth 3 (`pointsFrom`), any other basket 2. The clock stops while a basket is
celebrated. The computer's players (`think()`) jump now and then when they lean towards the ball.

## Football (`footballLogic.ts`)

Seen from above, players are discs (keepers have a white rim), my team attacks the right goal. A player who reaches the
ball holds it. `order()` is the child's tap: a teammate = pass, the right-hand goal = shot, anywhere else = the active
player (ringed: the holder, else the closest to the ball) runs there. Without a tap the closest player chases the ball
and the others keep their shape. The PASS button picks `bestMate()` (far up, with room, a clear way), SHOOT aims away
from the keeper. A holder is safe for `SAFE` seconds, then an opponent touching them takes the ball, and the robbed one stands dazed
for `STUN` seconds (without it the ball ping-ponged between two players for ever).

## Martial arts: fighters and superpowers

`fighters.ts` has the 15 fighters (id, power, gi, head) and builds every pose of every one as SVG text; `Karate.preload()`
turns them into textures (`fighter-<id>-<pose>`), so there are no art files per fighter (`karate-ready.svg` is only the
card icon). Strikes and parries charge the superpower (`CHARGE`): fire (big damage), ice (freeze), lightning (damage and
shock), heart (full health), sparkles (shield). It goes through the opponent's guard.

## Football league (`League`, data in `leagueData.ts`, save in `stadium/footballSave.ts`)

The football card opens the league: fifteen clubs, each stronger than the one before (five to a page) (beating one opens the next, a win
pays its `prize`), and a shop of sixty players (ten to a page). A player has a size (`r`), `speed` and `power`; big ones are harder to rob.
Bought players replace rookies automatically (`squadOf`, the dearest furthest forward). The match (`Football`, with
`{ level }`) returns to the league.

`BaseballLeague` is the same screen (`League` with another `LeagueSpec`) with its own save (`stadium/baseballSave.ts`).
The clubs' speeds are `baseballClub(level)`; the players on sale are the football ones: `r` is size and catch radius,
`speed` how fast they run, `power` how forgiving the swing is. Bought players join the line-up of three (`lineUp`).

## Two players on one iPad (`versus` in `sport.ts`)

The 👤 / 👥 button (`modeButton`, top right in the lobby, and next to the title in the football league) flips
`versus.two`; the four sports read it in `create()`. Red is team 0 / the lower or left player, blue the other. A two-player
game gives no stars or coins (`win(0, { noStars: true, message: verdict(red, blue) })`) and ends with who won.

- Table tennis, hockey: a finger on each half moves that half's paddle/stick (the computer's `think` is off); first to 5 points / 3 goals.
- Basketball: the computer is off (`step(c, dt, random, false)`); a red and a blue JUMP button (`tap(court, team)`) at the bottom, no taps on the court. With one child there is one JUMP button, and a tap anywhere still jumps.
- Football: both teams are rookies, four buttons (PASS, SHOOT per team, `pass/shoot(m, team)`, `step(..., [0, 1])`), no taps on the pitch; each team's ring and pale buttons follow `active(m, team)`.
