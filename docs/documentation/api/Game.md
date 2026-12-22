# Game

?> Using TypeScript? Check out [the TypeScript docs](typescript.md) on how to type your game object.

```js
{
  // The name of the game.
  name: 'tic-tac-toe',

  // Function that returns the initial value of G.
  // setupData is an optional custom object that is
  // passed through the Game Creation API.
  setup: ({ ctx, ...plugins }, setupData) => G,

  // Optional function to validate the setupData before
  // matches are created. If this returns a value,
  // an error will be reported to the user and match
  // creation is aborted.
  validateSetupData: (setupData, numPlayers) => 'setupData is not valid!',

  moves: {
    // short-form move.
    A: ({ G, ctx, playerID, events, random, ...plugins }, ...args) => {},

    // long-form move.
    B: {
      // The move function.
      move: ({ G, ctx, playerID, events, random, ...plugins }, ...args) => {},
      // Prevents undoing the move.
      // Can also be a function: ({ G, ctx }) => true/false
      undoable: false,
      // Prevents the move arguments from showing up in the log.
      redact: true,
      // Prevents the move from running on the client.
      client: false,
      // Prevents the move counting towards a player’s number of moves.
      noLimit: true,
      // Processes the move even if it was dispatched from an out-of-date client.
      // This can be risky; check the validity of the state update in your move.
      ignoreStaleStateID: true,
    },
  },

  // Everything below is OPTIONAL.

  // Function that allows you to tailor the game state to a specific player.
  playerView: ({ G, ctx, playerID }) => G,

  // The seed used by the pseudo-random number generator.
  seed: 'random-string',

  turn: {
    // The turn order.
    order: TurnOrder.DEFAULT,

    // Called at the beginning of a turn.
    onBegin: ({ G, ctx, events, random, ...plugins }) => G,

    // Called at the end of a turn.
    onEnd: ({ G, ctx, events, random, ...plugins }) => G,

    // Ends the turn if this returns true.
    // Returning { next }, sets next playerID.
    endIf: ({ G, ctx, random, ...plugins }) => (
      true | { next: '0' }
    ),

    // Called after each move.
    onMove: ({ G, ctx, events, random, ...plugins }) => G,

    // Prevents ending the turn before a minimum number of moves.
    minMoves: 1,

    // Ends the turn automatically after a number of moves.
    maxMoves: 1,

    // Calls setActivePlayers with this as argument at the
    // beginning of the turn.
    activePlayers: { ... },

    stages: {
      A: {
        // Players in this stage are restricted to moves defined here.
        moves: { ... },

        // Players in this stage will be moved to the stage specified
        // here when the endStage event is called.
        next: 'B'
      },

      ...
    },
  },

  phases: {
    A: {
      // Called at the beginning of a phase.
      onBegin: ({ G, ctx, events, random, ...plugins }) => G,

      // Called at the end of a phase.
      onEnd: ({ G, ctx, events, random, ...plugins }) => G,

      // Ends the phase if this returns true.
      endIf: ({ G, ctx, random, ...plugins }) => true,

      // Overrides `moves` for the duration of this phase.
      moves: { ... },

      // Overrides `turn` for the duration of this phase.
      turn: { ... },

      // Make this phase the first phase of the game.
      start: true,

      // Set the phase to enter when this phase ends.
      // Can also be a function: ({ G, ctx }) => 'nextPhaseName'
      next: 'nextPhaseName',
    },

    ...
  },

  // The minimum and maximum number of players supported
  // (This is only enforced when using the Lobby server component.)
  minPlayers: 1,
  maxPlayers: 4,

  // Ends the game if this returns anything.
  // The return value is available in `ctx.gameover`.
  endIf: ({ G, ctx, random, ...plugins }) => obj,

  // Called at the end of the game.
  // `ctx.gameover` is available at this point.
  onEnd: ({ G, ctx, events, random, ...plugins }) => G,

  // Disable undo feature for all the moves in the game
  disableUndo: true,

  // Transfer delta state with JSON Patch in multiplayer
  deltaState: true,
}
```

## Move inputs, enumeration, and transitions

Long-form moves can describe inputs for a form, list concrete actions for a
player, and queue an event after the move succeeds. Each feature is optional.

```ts
import type { Game } from 'boardgame.io';
import { getAvailableMoves, getLegalActions, INVALID_MOVE } from 'boardgame.io/core';

const game: Game<{ coins: number }> = {
  setup: () => ({ coins: 5 }),
  phases: {
    collect: {
      start: true,
      moves: {
        take: {
          metadata: {
            id: 'take-coins',
            label: 'Take coins',
            stateRefs: ['coins'],
          },
          inputs: { count: { type: 'integer', min: 1, max: 2 } },
          enumerate: ({ G }) => [1, 2].filter(n => n <= G.coins).map(n => [n]),
          move: ({ G }, count: number) => {
            if (![1, 2].includes(count) || count > G.coins) return INVALID_MOVE;
            G.coins -= count;
          },
          transitions: [
            { event: 'setPhase', target: 'score', when: ({ G }) => G.coins === 0 },
            { event: 'endTurn', label: 'Next player' },
          ],
        },
      },
    },
    score: {},
  },
};

// Given the initial G and ctx from a client:
getAvailableMoves(game, ctx, '0'); // { take: ... }
getLegalActions(game, G, ctx, '0');
// [{ move: 'take', args: [1] }, { move: 'take', args: [2] }]
```

### Describing a move

`Game`, `PhaseConfig`, `TurnConfig`, `StageConfig`, `LongFormMove`, and `Transition` each
accept `metadata?: EditorMetadata`, for example `metadata: { label: 'Draw' }`.
Inside `metadata`, `id`, `label`, `description`,
`requirements`, `effects`, and `actor` are optional strings; `stateRefs` is an
optional string array. The move's map key remains its dispatch name.

`metadata.rules` stores plain-language specifications beside their implementations.
For example, `rules: { onBegin: { text: 'Deal five cards.', needsReview: true } }`
records a change that the implementation owner still needs to review. Each entry
has a `text` string and an optional `needsReview` flag. Supported keys are `setup`,
`playerView`, `onBegin`, `onMove`, `onEnd`, `endIf`, `next`, `order`, `move`,
`enumerate`, and `when`. The engine never executes these descriptions or treats
them as predicates.

`inputs` is a `Record<string, MoveInput>` keyed by argument name. Each input
requires a `type`: `string`, `integer`, `number`, `boolean`, `component`, or
`select`. Optional fields are `label` and `source` (strings), `min` and `max`
(numbers), and `options` (a string array). A form can use these hints to
build positional arguments. The engine does not coerce or validate them.
Check the arguments and the current state in `move`, returning `INVALID_MOVE`
when necessary.

### Discovering actions

Both helpers accept the game definition or the processed client game.
They return empty results after game over and for inactive players. A stage's
`moves` map replaces the phase's map, which in turn replaces the global map.
An omitted map falls back to the outer scope; an empty map blocks all moves.

- `getAvailableMoves(game, ctx, playerID)` returns the `MoveMap` in scope,
  including short-form moves and moves with free-form inputs. Treat the
  returned definitions as read-only.
- `getLegalActions(game, G, ctx, playerID)` returns `LegalAction[]` from
  the in-scope moves that define `enumerate({ G, ctx, playerID })`. Return
  one positional argument array per action, `[[]]` for one action with no
  arguments, or `[]` for none. This query does not run moves or infer actions
  from input descriptors. Keep enumerators pure.

When any move defines `enumerate`, the engine uses `getLegalActions` as the
default bot enumerator. `new RandomBot({ game })` and `new MCTSBot({ game })`
also support it. An explicit `game.ai.enumerate` takes precedence for bots,
as does a bot's own `enumerate` option. Neither changes `getLegalActions`.

### Queuing a transition

After a successful move, the engine checks `transitions` in array order
before `turn.onMove`. A pure `when({ G, ctx, playerID })` sees the move's
final `G`, whether the move mutated it or returned a replacement, and the
move's original `ctx`. Only the first matching transition queues an event.
Omit `when` for an unconditional fallback. No match queues nothing, and
`INVALID_MOVE` skips all predicates.

Each `Transition<G>` can include `id`, `label`, and `description` strings.
Use one of these event shapes:

| `event` | Additional field |
| --- | --- |
| `setPhase`, `setStage` | `target: string` |
| `endPhase`, `endStage`, `endTurn` | None |
| `setActivePlayers` | `players: ActivePlayersArg` |

Direct `events.*` calls inside the move are queued first. Transitions use
the same [event queue](events.md), so normal hooks, move limits, and checks
for an already-ended turn or phase still apply.

Import the TypeScript types from `boardgame.io` and the runtime helpers from
`boardgame.io/core`.
