# Math Tug-of-War 🪢

A colourful 2-player maths game for kids. Both players get the same question. The first
correct answer pulls the rope one step toward that player, and whoever pulls it all the way
to their side wins.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # engine unit tests (Vitest)
npm run build      # production build in dist/
```

## Modes

| Mode | What happens |
|---|---|
| **Play!** (Player vs Player) | Two players share one device. The first correct answer pulls the rope. |
| **Practice** | One child, a set number of questions (default 10), with no opponent. Wrong answers show the working. |
| **Challenge** | Player vs Player against a match clock (default 90 s) plus a 15 s round timer. When time runs out, whoever has the rope on their side wins. |
| **Mixed** | Random questions from all four operations. |

Operations: addition, subtraction, multiplication, division (whole-number answers only), or mixed.
Difficulty: Beginner / Intermediate / Advanced.

## Controls

- **Touch / mouse:** each player taps their own number pad.
- **Keyboard:** Player 1 uses the top number row, `Backspace` and `Enter`. Player 2 uses the
  numpad, `.` to delete, and numpad `Enter` or `+` to submit. `Esc` pauses the game.

## Rules the engine enforces (`src/engine/game.ts`)

- Both players get the same question each round.
- Each player can answer **once** per round. A wrong answer locks that player out for the
  round, so they can't guess repeatedly or submit twice.
- The first correct answer ends the round right away, so two players can never win the same round.
- Answers that arrive after the round ends, while the game is paused, or for an earlier round are ignored.
- A wrong answer never moves the rope.
- The answer and an optional step-by-step explanation appear between rounds whenever
  someone got it wrong or the timer ran out. The answer is never shown mid-round, because
  the other player would see it.

## Learning features

- Encouraging messages after every answer, with no red crosses or harsh sounds.
- A step-by-step explanation for every question ("Show me how", or always on in Settings).
- Stars for every correct answer, plus a star just for playing. Winners and perfect practice runs get bonus stars.
- 13 badges, such as Hot Streak, Lightning Brain, Division Hero and Never Give Up.
- **My Progress** shows accuracy per player and per operation, recent games, and how much
  they've improved compared with earlier games.

Progress and settings are saved in `localStorage` on the device. There is no backend and no login.

## Project layout

```
src/
  engine/       Pure game logic + tests (no React)
    questions.ts  question generator + explanations
    game.ts       round/rope reducer
    rewards.ts    stars, badges, improvement
    storage.ts    localStorage settings & profiles
  audio/sound.ts  Web Audio synthesized sound effects (no files)
  components/     Character (SVG), TugArena, PlayerPanel, QuestionCard, UI kit
  screens/        Home, Game, Results, Progress
```

Stack: React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide icons, Vite, Vitest.
