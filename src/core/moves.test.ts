import type {
  EditorMetadata,
  Game,
  LegalAction,
  LongFormMove,
  MoveInput,
  Transition,
} from '../../packages/main';
import {
  getAvailableMoves,
  getLegalActions,
  INVALID_MOVE,
  Stage,
} from '../../packages/core';
import { MCTSBot } from '../ai/mcts-bot';
import { RandomBot } from '../ai/random-bot';
import { makeMove } from './action-creators';
import { ProcessGameConfig } from './game';
import { InitializeGame } from './initialize';
import { CreateGameReducer } from './reducer';

jest.mock('./logger', () => ({ info: jest.fn(), error: jest.fn() }));

describe('move discovery', () => {
  test('preserves nested editor metadata through processing and stage lookup', () => {
    const game: Game = {
      metadata: { label: 'Game' },
      phases: {
        play: {
          metadata: { label: 'Play' },
          start: true,
          turn: {
            metadata: { label: 'Turn' },
            activePlayers: { currentPlayer: 'pick' },
            stages: {
              pick: {
                metadata: { label: 'Pick' },
                moves: {
                  take: {
                    metadata: { label: 'Take' },
                    move: () => {},
                    transitions: [{ event: 'endTurn', label: 'Next player' }],
                  },
                },
              },
            },
          },
        },
      },
    };
    const processed = ProcessGameConfig(game);
    const { ctx } = InitializeGame({ game: processed });
    const phase = processed.phases[ctx.phase];
    expect(processed.metadata.label).toBe('Game');
    expect(phase.metadata.label).toBe('Play');
    expect(phase.turn.metadata.label).toBe('Turn');
    expect(phase.turn.stages.pick.metadata.label).toBe('Pick');
    expect(getAvailableMoves(processed, ctx, '0').take).toMatchObject({
      metadata: { label: 'Take' },
      transitions: [{ event: 'endTurn', label: 'Next player' }],
    });
  });

  test('returns form and legacy moves but only enumerates explicit tuples', () => {
    const metadata: EditorMetadata = {
      id: 'draw',
      label: 'Draw cards',
      description: 'Take cards from the deck.',
      requirements: 'Cards remain.',
      effects: 'Add cards to hand.',
      stateRefs: ['deck'],
      actor: 'current player',
    };
    const count: MoveInput = { type: 'integer', min: 1, max: 2 };
    const game: Game<{ deck: number }> = {
      setup: () => ({ deck: 2 }),
      moves: {
        draw: {
          metadata,
          inputs: { count },
          move: jest.fn(),
          enumerate: ({ G, ctx, playerID }) =>
            Array.from({ length: G.deck }, (_, i) => [
              i + 1,
              playerID,
              ctx.turn,
            ]),
        },
        name: { move: jest.fn(), inputs: { name: { type: 'string' } } },
        legacy: jest.fn(),
        skip: { move: jest.fn(), enumerate: () => [[]] },
        blocked: { move: jest.fn(), enumerate: () => [] },
      },
    };
    const { G, ctx } = InitializeGame({ game });
    const available = getAvailableMoves(game, ctx, '0');
    expect(available).toEqual(game.moves);
    expect(available.draw).toMatchObject({ metadata, inputs: { count } });
    const actions: LegalAction[] = getLegalActions(game, G, ctx, '0');
    expect(actions).toEqual([
      { move: 'draw', args: [1, '0', 1] },
      { move: 'draw', args: [2, '0', 1] },
      { move: 'skip', args: [] },
    ]);
    expect((available.draw as LongFormMove).move).not.toHaveBeenCalled();
  });

  test('inactive players and finished games never run enumerators', () => {
    const enumerate = jest.fn(() => [[]]);
    const game = { moves: { play: { move: jest.fn(), enumerate } } };
    const { G, ctx } = InitializeGame({ game });
    for (const context of [
      { ...ctx, currentPlayer: '1' },
      { ...ctx, activePlayers: { '1': Stage.NULL } },
      { ...ctx, gameover: false },
    ]) {
      expect(getAvailableMoves(game, context, '0')).toEqual({});
      expect(getLegalActions(game, G, context, '0')).toEqual([]);
    }
    expect(enumerate).not.toHaveBeenCalled();
  });

  test('stage and phase maps replace outer maps, including empty maps', () => {
    const play = (scope: string) => ({
      move: jest.fn(),
      enumerate: () => [[scope]],
    });
    const game: Game = {
      moves: { play: play('global'), other: jest.fn() },
      turn: { stages: { choose: { moves: { play: play('stage') } } } },
      phases: {
        deal: { moves: { play: play('phase') } },
        wait: { moves: {} },
        local: { turn: { stages: { choose: { moves: {} } } } },
      },
    };
    const { G, ctx } = InitializeGame({ game: {} });
    const acting = { ...ctx, activePlayers: { '1': 'choose' } };
    const deal = { ...acting, phase: 'deal' };
    expect(getLegalActions(game, G, ctx, '0')).toEqual([
      { move: 'play', args: ['global'] },
    ]);
    expect(getLegalActions(game, G, deal, '1')).toEqual([
      { move: 'play', args: ['stage'] },
    ]);
    expect(getAvailableMoves(game, deal, '1')).not.toHaveProperty('other');
    expect(
      getLegalActions(
        game,
        G,
        { ...deal, activePlayers: { '1': Stage.NULL } },
        '1',
      ),
    ).toEqual([{ move: 'play', args: ['phase'] }]);
    expect(getAvailableMoves(game, { ...ctx, phase: 'wait' }, '0')).toEqual({});
    expect(getAvailableMoves(game, { ...acting, phase: 'local' }, '1')).toEqual(
      {},
    );
  });
});

describe('transitions', () => {
  test('uses the first match on mutated G, before lifecycle hooks', () => {
    const later = jest.fn(() => true);
    const game: Game<{ log: string[] }> = {
      setup: () => ({ log: [] }),
      phases: {
        start: {
          start: true,
          moves: {
            go: {
              move: ({ G }) => {
                G.log.push('move');
              },
              transitions: [
                { event: 'endTurn', when: ({ G }) => G.log.length === 0 },
                {
                  event: 'setPhase',
                  target: 'finish',
                  when: ({ G, ctx, playerID }) =>
                    G.log.length === 1 &&
                    ctx.phase === 'start' &&
                    playerID === '0',
                },
                { event: 'endTurn', when: later },
              ],
            },
          },
          turn: {
            onMove: ({ G }) => {
              G.log.push('onMove');
            },
            onEnd: ({ G }) => {
              G.log.push('endTurn');
            },
          },
          onEnd: ({ G }) => {
            G.log.push('endPhase');
          },
        },
        finish: {
          onBegin: ({ G }) => {
            G.log.push('beginPhase');
          },
        },
      },
    };
    const reduce = CreateGameReducer({ game });
    const state = reduce(InitializeGame({ game }), makeMove('go', [], '0'));
    expect(state.ctx.phase).toBe('finish');
    expect(state.G.log).toEqual([
      'move',
      'onMove',
      'endTurn',
      'endPhase',
      'beginPhase',
    ]);
    expect(later).not.toHaveBeenCalled();
  });

  test('uses replacement G, respects no match, then follows phase.next', () => {
    const transitions: Transition<{ total: number }>[] = [
      { id: 'done', event: 'endPhase', when: ({ G }) => G.total === 2 },
    ];
    const game: Game<{ total: number }> = {
      setup: () => ({ total: 0 }),
      phases: { first: { start: true, next: 'second' }, second: {} },
      moves: {
        add: { move: ({ G }) => ({ total: G.total + 1 }), transitions },
      },
    };
    const reduce = CreateGameReducer({ game });
    const first = reduce(InitializeGame({ game }), makeMove('add', [], '0'));
    expect(first.ctx.phase).toBe('first');
    const second = reduce(first, makeMove('add', [], '0'));
    expect(second.ctx.phase).toBe('second');
    expect(second.G.total).toBe(2);
  });

  test('invalid moves discard mutations and skip predicates and events', () => {
    const when = jest.fn(() => true);
    const game: Game = {
      moves: {
        reject: {
          move: ({ G, events }) => {
            G.changed = true;
            events.endTurn();
            return INVALID_MOVE;
          },
          transitions: [{ event: 'endPhase', when }],
        },
      },
    };
    const initial = InitializeGame({ game });
    const state = CreateGameReducer({ game })(
      initial,
      makeMove('reject', [], '0'),
    );
    expect(when).not.toHaveBeenCalled();
    expect(state).toMatchObject({
      G: initial.G,
      ctx: initial.ctx,
      _stateID: 0,
    });
    expect(state.G.changed).toBeUndefined();
  });

  test('setActivePlayers, setStage and endStage target the acting player', () => {
    const game: Game = {
      moves: {
        ask: {
          move: () => {},
          transitions: [
            { event: 'setActivePlayers', players: { others: 'reply' } },
          ],
        },
      },
      turn: {
        stages: {
          reply: {
            moves: {
              respond: {
                move: () => {},
                transitions: [
                  {
                    event: 'setStage',
                    target: 'confirm',
                    when: ({ playerID }) => playerID === '1',
                  },
                ],
              },
            },
          },
          confirm: {
            moves: {
              ok: { move: () => {}, transitions: [{ event: 'endStage' }] },
            },
          },
        },
      },
    };
    const reduce = CreateGameReducer({ game });
    const ask = reduce(InitializeGame({ game }), makeMove('ask', [], '0'));
    expect(ask.ctx.activePlayers).toEqual({ '1': 'reply' });
    const reply = reduce(ask, makeMove('respond', [], '1'));
    expect(reply.ctx.activePlayers).toEqual({ '1': 'confirm' });
    const finish = reduce(reply, makeMove('ok', [], '1'));
    expect(finish.ctx.activePlayers).toBeNull();
    expect(finish.ctx.currentPlayer).toBe('0');
  });

  test('queues after direct events and suppresses duplicate turn endings', () => {
    const game: Game = {
      moves: {
        pass: {
          move: ({ events }) => events.endTurn({ next: '2' }),
          transitions: [{ event: 'endTurn' }],
        },
      },
    };
    const state = InitializeGame({ game, numPlayers: 3 });
    const result = CreateGameReducer({ game })(
      state,
      makeMove('pass', [], '0'),
    );
    expect(result.ctx).toMatchObject({ currentPlayer: '2', turn: 2 });
  });

  test('a queued transition waits for the server in multiplayer', () => {
    const game: Game = {
      moves: {
        pass: {
          move: () => ({ moved: true }),
          transitions: [{ event: 'endTurn' }],
        },
      },
    };
    const state = InitializeGame({ game });
    const action = makeMove('pass', [], '0');
    const client = CreateGameReducer({ game, isClient: true })(state, action);
    expect(client).toMatchObject({ G: state.G, _stateID: 0 });
    expect(client.G.moved).toBeUndefined();
    const server = CreateGameReducer({ game })(state, action);
    expect(server).toMatchObject({
      G: { moved: true },
      ctx: { currentPlayer: '1' },
    });
  });
});

describe('AI enumeration', () => {
  test('stage-only enumerators supply the default to clients and bots', () => {
    const game: Game = {
      turn: {
        activePlayers: { others: 'pick' },
        stages: {
          pick: {
            moves: { choose: { move: () => {}, enumerate: () => [[3]] } },
          },
        },
      },
    };
    const processed = ProcessGameConfig(game);
    const { G, ctx } = InitializeGame({ game: processed });
    expect(processed.ai.enumerate(G, ctx, '0')).toEqual([]);
    expect(processed.ai.enumerate(G, ctx, '1')).toEqual([
      { move: 'choose', args: [3] },
    ]);
    for (const bot of [new RandomBot({ game }), new MCTSBot({ game })]) {
      expect(bot.enumerate(G, ctx, '1')).toEqual([
        makeMove('choose', [3], '1'),
      ]);
    }
  });

  test('explicit AI overrides the default without changing legal actions', () => {
    const game: Game = {
      moves: { play: { move: () => {}, enumerate: () => [[1], [2]] } },
      ai: { enumerate: () => [{ move: 'play', args: [2] }] },
    };
    const { G, ctx } = InitializeGame({ game });
    expect(ProcessGameConfig(game).ai).toBe(game.ai);
    expect(new RandomBot({ game }).enumerate(G, ctx, '0')).toEqual([
      makeMove('play', [2], '0'),
    ]);
    expect(getLegalActions(game, G, ctx, '0')).toHaveLength(2);
    expect(ProcessGameConfig({ moves: { play: () => {} } }).ai).toBeUndefined();
  });
});
