/*
 * Copyright 2017 The boardgame.io Authors
 *
 * Use of this source code is governed by a MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 */

import React from 'react';
import { act } from '@testing-library/react';
import type { BoardProps } from './react';
import { Client } from './react';
import { Local } from './transport/local';
import { SocketIO } from './transport/socketio';
import { renderClassComponent } from '../testing/react-test-utils';

type TestBoardProps = BoardProps & {
  doStuff?: () => boolean;
  extraValue?: number;
};

let latestBoardProps: TestBoardProps | undefined;

class TestBoard extends React.Component<TestBoardProps> {
  render() {
    latestBoardProps = this.props;
    return <div id="board">Board</div>;
  }
}

beforeEach(() => {
  latestBoardProps = undefined;
});

test('board is rendered', () => {
  const Board = Client({
    game: {},
    board: TestBoard,
  });

  const game = renderClassComponent(Board, {} as never);

  expect(latestBoardProps?.isActive).toBe(true);
  expect(game.container.textContent).toContain('Board');

  game.unmount();
});

test('board props', () => {
  const Board = Client({
    game: {},
    board: TestBoard,
  });
  const game = renderClassComponent(Board, {} as never);

  expect(latestBoardProps?.isMultiplayer).toBe(false);
  expect(latestBoardProps?.isActive).toBe(true);

  game.unmount();
});

test('can pass extra props to Client', () => {
  const Board = Client({
    game: {},
    board: TestBoard,
  });
  const game = renderClassComponent(Board, {
    doStuff: () => true,
    extraValue: 55,
  } as never);

  expect(latestBoardProps?.doStuff?.()).toBe(true);
  expect(latestBoardProps?.extraValue).toBe(55);

  game.unmount();
});

test('debug ui can be turned off', () => {
  const Board = Client({
    game: {},
    board: TestBoard,
    debug: false,
  });

  const game = renderClassComponent(Board, {} as never);
  expect(game.container.querySelector('.debug-ui')).toBeNull();

  game.unmount();
});

test('custom loading component', () => {
  const Loading = () => <div>custom</div>;
  const Board = Client({
    game: {},
    loading: Loading,
    board: TestBoard,
    multiplayer: SocketIO(),
  });
  const game = renderClassComponent(Board, {} as never);

  expect(game.container.textContent).toContain('custom');

  game.unmount();
});

test('can pass empty board', () => {
  const Board = Client({
    game: {},
  });

  const game = renderClassComponent(Board, {} as never);
  expect(game.getInstance()).toBeTruthy();

  game.unmount();
});

test('move api', () => {
  const Board = Client({
    game: {
      moves: {
        A: (_, arg) => ({ arg }),
      },
    },
    board: TestBoard,
  });

  const game = renderClassComponent(Board, {} as never);

  expect(latestBoardProps?.G).toEqual({});
  act(() => {
    latestBoardProps?.moves.A(42);
  });
  expect(latestBoardProps?.G).toEqual({ arg: 42 });

  game.unmount();
});

test('update matchID / playerID', () => {
  let Board = Client({
    game: {
      moves: {
        A: (_, arg) => ({ arg }),
      },
    },
    board: TestBoard,
  });
  let game = renderClassComponent(Board, {} as never);

  game.setProps({ matchID: 'a' });
  game.setProps({ playerID: '3' });
  expect((game.getInstance() as any).transport).toBeUndefined();

  game.unmount();

  Board = Client({
    game: {
      moves: {
        A: (_, arg) => ({ arg }),
      },
    },
    board: TestBoard,
    multiplayer: Local(),
  });
  game = renderClassComponent(Board, {
    matchID: 'a',
    playerID: '1',
    credentials: 'foo',
  } as never);

  const wrappedBoard = game.getInstance() as any;
  const transport = wrappedBoard.client.transport;
  const client = wrappedBoard.client;

  const spy1 = jest.spyOn(transport, 'updateMatchID');
  const spy2 = jest.spyOn(transport, 'updatePlayerID');
  const spy3 = jest.spyOn(client, 'updateCredentials');

  expect(transport.matchID).toBe('a');
  expect(transport.playerID).toBe('1');

  game.setProps({ matchID: 'a' });
  game.setProps({ playerID: '1' });
  game.setProps({ credentials: 'foo' });

  expect(transport.matchID).toBe('a');
  expect(transport.playerID).toBe('1');
  expect(spy1).not.toHaveBeenCalled();
  expect(spy2).not.toHaveBeenCalled();
  expect(spy3).not.toHaveBeenCalled();

  game.setProps({ matchID: 'next' });
  game.setProps({ playerID: 'next' });
  game.setProps({ credentials: 'bar' });

  expect(transport.matchID).toBe('next');
  expect(transport.playerID).toBe('next');
  expect(spy1).toHaveBeenCalled();
  expect(spy2).toHaveBeenCalled();
  expect(spy3).toHaveBeenCalled();

  game.unmount();
});

test('local playerView', () => {
  const Board = Client({
    game: {
      setup: () => ({ secret: true }),
      playerView: ({ playerID }) => ({ stripped: playerID }),
    },
    board: TestBoard,
    numPlayers: 2,
  });

  const game = renderClassComponent(Board, { playerID: '1' } as never);
  expect(latestBoardProps?.G).toEqual({ stripped: '1' });

  game.unmount();
});

test('reset Game', () => {
  const Board = Client({
    game: {
      moves: {
        A: (_, arg) => ({ arg }),
      },
    },
    board: TestBoard,
  });

  const game = renderClassComponent(Board, {} as never);
  const initial = {
    G: { ...latestBoardProps?.G },
    ctx: { ...latestBoardProps?.ctx },
  };

  expect(latestBoardProps?.G).toEqual({});
  act(() => {
    latestBoardProps?.moves.A(42);
  });
  expect(latestBoardProps?.G).toEqual({ arg: 42 });
  act(() => {
    latestBoardProps?.reset();
  });
  expect(latestBoardProps?.G).toEqual(initial.G);
  expect(latestBoardProps?.ctx).toEqual(initial.ctx);

  game.unmount();
});
