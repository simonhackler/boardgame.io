import type {
  Ctx,
  Game,
  LegalAction,
  MoveMap,
  MoveFn,
  PlayerID,
  Transition,
} from '../types';
import { INVALID_MOVE } from './constants';

export function isPlayerActive(ctx: Ctx, playerID: PlayerID): boolean {
  return ctx.activePlayers
    ? Object.hasOwn(ctx.activePlayers, playerID)
    : ctx.currentPlayer === playerID;
}

/** A more specific move map replaces the entire outer map, even if empty. */
export function getScopedMoves<G, PluginAPIs extends Record<string, unknown>>(
  game: Game<G, PluginAPIs>,
  ctx: Ctx,
  playerID: PlayerID,
): MoveMap<G, PluginAPIs> {
  const phase = ctx.phase ? game.phases?.[ctx.phase] : undefined;
  const turn = phase?.turn ?? game.turn;
  const stage = ctx.activePlayers?.[playerID];
  const stageMoves = stage == null ? undefined : turn?.stages?.[stage]?.moves;
  return stageMoves ?? phase?.moves ?? game.moves ?? {};
}

/** Includes unenumerated moves, e.g. moves with free-form inputs. */
export function getAvailableMoves<
  G,
  PluginAPIs extends Record<string, unknown> = Record<string, unknown>,
>(
  game: Game<G, PluginAPIs>,
  ctx: Ctx,
  playerID: PlayerID,
): MoveMap<G, PluginAPIs> {
  if (ctx.gameover !== undefined || !isPlayerActive(ctx, playerID)) return {};
  return getScopedMoves(game, ctx, playerID);
}

/** Only explicit move enumerators supply concrete argument tuples. */
export function getLegalActions<
  G,
  PluginAPIs extends Record<string, unknown> = Record<string, unknown>,
>(
  game: Game<G, PluginAPIs>,
  G: G,
  ctx: Ctx,
  playerID: PlayerID,
): LegalAction[] {
  const moves = getAvailableMoves(game, ctx, playerID);
  const actions: LegalAction[] = [];
  for (const [move, config] of Object.entries(moves)) {
    if (typeof config === 'function' || !config.enumerate) continue;
    for (const args of config.enumerate({ G, ctx, playerID })) {
      actions.push({ move, args });
    }
  }
  return actions;
}

/** Run after Immer finalizes G, while still inside the move's event context. */
export function withTransitions(
  move: MoveFn,
  transitions: Transition[],
): MoveFn {
  return (context, ...args) => {
    const G = move(context, ...args);
    if (G === INVALID_MOVE) return INVALID_MOVE;

    const { ctx, playerID, events } = context;
    const transition = transitions.find(
      ({ when }) => !when || when({ G, ctx, playerID }),
    );
    if (!transition) return G;

    switch (transition.event) {
      case 'setPhase':
      case 'setStage':
        events[transition.event](transition.target);
        break;
      case 'setActivePlayers':
        events.setActivePlayers(transition.players);
        break;
      default:
        events[transition.event]();
    }
    return G;
  };
}
