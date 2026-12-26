# One Degree

[**Play One Degree**](https://juneaubeanlogan.github.io/one-degree/) · [How it was built](PROMPTS.md) · [Try the Extra Set lesson](https://extraset.fun/grade/6/lesson/l23)

![An 11° forehand on a floating clay court in Alaska. Predict how the bounce moves when the ball leaves the racket at 12°.](One-Degree.png)

A player launches a forehand at 11°. Raise it to 12°. How far does the bounce move?

To play offline, download [dist/index.html](dist/index.html) and open the file in a browser. Everything needed for the game is inside that file. You can play offline. The optional Extra Set link opens a public lesson when you choose it.

## Play

1. Predict the effect of changing the angle, then spin, then net clearance. Choose a response or press 1, 2 or 3. The old flight appears in white dashes.
2. Open **1M shots**. Drag Time to freeze the flights. Change Angle and Aim to land within one centimeter of the baseline. The small plus and minus buttons let you move by one step.
3. Select the paper icon. Work six problems on paper, check answers locally or print the activity and the key on separate pages.

Drag the court to orbit. Pinch or scroll to zoom. Double-click to restore the view. C cycles cameras, M toggles sound, R replays a result, and L opens or closes the lab. Escape closes a dialog or leaves the lab. The game respects reduced-motion preferences and can run as a court diagram without WebGL 2.

## How 1,002,001 calls fit in one browser

The grid combines 1,001 launch angles from 4° to 14° with 1,001 directions from −16° to +4°. The initial speed is 112 km/h with 2,000 revolutions per minute of topspin.

In still air with pure topspin, a left or right turn rotates the flight without changing its height at each distance traveled. [The solver](src/flight.js) integrates 1,001 vertical flight paths, including gravity, drag and spin. [The field calculation](src/field.js) turns every path in all 1,001 directions. It checks the height at the crossing point against the sagging net and compares the landing point with the singles lines. All 1,002,001 outcomes count. The view shows 51 × 51 moving points plus a selection of trails and the chosen shot.

The fixed grid contains 552,746 in, 132,313 net hits and 316,942 out. Those proportions describe the grid. They do not predict a player's odds.

## Why 1.13 m and 1.11 m are both right

The two bounce marks are about 1.13 m apart along the diagonal shot. The change in depth across the baseline is about 1.11 m. The player also sent the ball sideways. [The paper set](src/lesson.js) asks for depth in whole centimeters and uses the numbers printed in the table.

## Model limits

The [official court diagram](https://www.itftennis.com/media/7221/2026-rules-of-tennis-english.pdf#page=36) supplies the court dimensions. The ball has a 33.5 mm radius and a mass of 57.7 g. A fourth-order Runge–Kutta calculation updates velocity and position 240 times per simulated second. Net and ground events are interpolated between steps. The net uses a parabolic sag approximation. The call uses the point below the ball center, without modeling a compressed contact patch. The drawn ball, rings and trails are enlarged for visibility.

Drag and spin use simplified coefficients inspired by [tennis-ball flight experiments](https://twu.tennis-warehouse.com/learning_center/aerodynamics2.php) and the [ITF ball research overview](https://www.itftennis.com/media/2279/balls-ball-research.pdf). The flight ends on first contact. There is no crosswind, sidespin or fitted player model. The readings are outputs of a teaching model, not measurements of a real match.

## Build and verify

Use Node.js 22 or newer and npm. A network connection is needed to download the development packages and the test browser.

```sh
npm ci
npx playwright install chromium
npm run check
```

The check builds the single HTML file, runs the flight and worksheet tests, then plays the packaged file in Chromium. To build without running tests, use `npm run build`. Only `dist/index.html` needs to be hosted. Any static host that serves HTML and allows its embedded scripts can run it.

## What is included

All court geometry, terrain, animation, questions and effects are produced in code. Three.js and its Reflector helper render the scene under the MIT license. Both typefaces, Barlow Condensed and Manrope, use the SIL Open Font License. The single HTML file includes all three notices. Sound effects use the browser audio engine, with sound off by default. There are no trackers, stored scores, sign-ins or external game assets.

[Read the build brief and decisions](PROMPTS.md).
