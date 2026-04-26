/*
 * Copyright 2018 The boardgame.io Authors
 *
 * Use of this source code is governed by a MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 */

import React from 'react';
import { act } from '@testing-library/react';
import Lobby from './react';
import { removeCookie, saveCookie } from './cookie';
import {
  actAsync,
  change,
  click,
  keyPress,
  renderClassComponent,
} from '../testing/react-test-utils';

global.fetch = jest.fn().mockReturnValue({
  ok: true,
  status: 200,
  json: () => [],
});

function NullComponent() {
  return null;
}

const getInput = (container: HTMLElement) =>
  container.querySelector('input') as HTMLInputElement;

const getButtonsByText = (container: HTMLElement, label: string) =>
  [...container.querySelectorAll('button')].filter(
    (button) => button.textContent === label
  );

const getRows = (container: HTMLElement) => [
  ...container.querySelectorAll('tbody tr'),
];

const getSelects = (container: HTMLElement) =>
  [...container.querySelectorAll('select')] as HTMLSelectElement[];

const getErrorText = (container: HTMLElement) =>
  container.querySelector('.error-msg')?.textContent?.trim() ?? '';

const getInstancesErrorText = (container: HTMLElement) =>
  container.querySelector('#instances .error-msg')?.textContent?.trim() ?? '';

const setMatches = (
  lobby: ReturnType<typeof renderClassComponent>,
  matches
) => {
  act(() => {
    (lobby.getInstance() as any).connection.matches = matches;
    (lobby.getInstance() as any).forceUpdate();
  });
};

describe('lobby', () => {
  let lobby: ReturnType<typeof renderClassComponent> | undefined;
  const spy = jest.fn();
  let setIntervalSpy;
  let clearIntervalSpy;
  let components: any[];
  const mountedLobby = () => {
    if (!lobby) {
      throw new Error('Lobby not mounted');
    }

    return lobby;
  };

  const lobbyInstance = () => mountedLobby().getInstance() as any;

  beforeEach(() => {
    setIntervalSpy = jest.spyOn(global, 'setInterval');
    clearIntervalSpy = jest.spyOn(global, 'clearInterval');
    components = [
      {
        board: 'Board1',
        game: { name: 'GameName1', minPlayers: 3, maxPlayers: 5 },
      },
      { board: 'Board2', game: { name: 'GameName2' } },
      {
        board: 'Board3',
        game: { name: 'GameName3', maxPlayers: 1 },
      },
    ];
  });

  afterEach(() => {
    lobby?.unmount();
    lobby = undefined;
    spy.mockReset();
    setIntervalSpy.mockRestore();
    clearIntervalSpy.mockRestore();
  });

  describe('specify servers', () => {
    test('gameServer', () => {
      const clientFactory = jest.fn().mockReturnValue(NullComponent);
      lobby = renderClassComponent(Lobby, {
        gameComponents: components,
        clientFactory,
        gameServer: 'localhost:9000',
      });

      act(() => {
        (lobby.getInstance() as any)._startMatch('GameName1', {
          numPlayers: 2,
        });
      });
      expect(clientFactory).toHaveBeenCalledWith(
        expect.objectContaining({
          multiplayer: expect.anything(),
        })
      );
    });
  });

  describe('login/logout', () => {
    beforeEach(() => {
      lobby = renderClassComponent(Lobby, {
        gameComponents: components,
      });
    });

    test('changing prop debug', () => {
      expect(() => {
        mountedLobby().setProps({
          debug: !lobbyInstance().props.debug,
        });
      }).not.toThrow();
    });

    describe('login succeeds', () => {
      beforeEach(() => {
        change(getInput(mountedLobby().container), 'Mark');
      });

      test('by clicking', () => {
        click(getButtonsByText(mountedLobby().container, 'Enter')[0]);
        expect(lobbyInstance().state.playerName).toBe('Mark');
      });

      test('by pressing enter', () => {
        keyPress(getInput(mountedLobby().container), 'Enter');
        expect(lobbyInstance().state.playerName).toBe('Mark');
      });
    });

    describe('login fails', () => {
      test('if no name entered', () => {
        change(getInput(mountedLobby().container), '');
        click(getButtonsByText(mountedLobby().container, 'Enter')[0]);
        expect(getErrorText(mountedLobby().container)).not.toBe('');
      });

      test('invalid key press', () => {
        const input = getInput(mountedLobby().container);
        const currentValue = input.value;
        keyPress(input, 'Wololo');
        expect(input.value).toBe(currentValue);
      });
    });

    describe('exiting lobby', () => {
      beforeEach(() => {
        setMatches(mountedLobby(), [
          {
            matchID: 'matchID1',
            players: {
              '0': { id: 0, name: 'Bob' },
              '1': { id: 1 },
            },
            gameName: 'GameName1',
          },
        ]);
      });

      test('disconnect from server', () => {
        lobbyInstance().connection.disconnect = spy;
        click(
          mountedLobby().container.querySelector(
            '#lobby-exit button'
          ) as HTMLButtonElement
        );
        expect(spy).toHaveBeenCalledWith();
      });
    });
  });

  describe('refresh during game', () => {
    beforeEach(() => {
      saveCookie(
        'lobbyState',
        {
          phase: 'play',
          playerName: 'Bob',
        },
        { path: '/' }
      );
      lobby = renderClassComponent(Lobby, {
        gameComponents: components,
      });
    });

    afterEach(() => {
      removeCookie('lobbyState', { path: '/' });
    });

    test('reset phase to list', () => {
      expect(lobbyInstance().state.phase).toBe('list');
    });
  });

  describe('refresh interval triggering', () => {
    test('refresh does not start on initial component mount', () => {
      lobby = renderClassComponent(Lobby, {
        gameComponents: components,
      });

      expect(setIntervalSpy).not.toHaveBeenCalled();
    });

    test('refresh starts when transitioning from ENTER lobby to LIST lobby', () => {
      lobby = renderClassComponent(Lobby, {
        gameComponents: components,
      });

      click(getButtonsByText(lobby.container, 'Enter')[0]);

      expect(setIntervalSpy).toHaveBeenCalledTimes(1);
      expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 2000);
    });

    test('refresh starts when component mounts and cookie state sends us to LIST', () => {
      saveCookie(
        'lobbyState',
        {
          phase: 'list',
          playerName: 'Bob',
        },
        { path: '/' }
      );
      lobby = renderClassComponent(Lobby, {
        gameComponents: components,
      });

      expect(setIntervalSpy).toHaveBeenCalledTimes(1);
      expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 2000);

      removeCookie('lobbyState', { path: '/' });
    });

    test('refresh stops when transitioning from LIST to PLAY', () => {
      saveCookie(
        'lobbyState',
        {
          phase: 'list',
          playerName: 'Bob',
        },
        { path: '/' }
      );
      lobby = renderClassComponent(Lobby, {
        gameComponents: components,
      });

      (lobby.getInstance() as any)._startMatch('GameName1', { numPlayers: 2 });

      expect(clearIntervalSpy).toHaveBeenCalledWith(
        (lobby.getInstance() as any)._currentInterval
      );

      removeCookie('lobbyState', { path: '/' });
    });
  });

  describe('refresh interval tracking', () => {
    beforeEach(() => {
      lobby = renderClassComponent(Lobby, {
        gameComponents: components,
      });
      click(getButtonsByText(lobby.container, 'Enter')[0]);
    });

    test('lobby stores an interval ID', () => {
      const { _currentInterval } = lobbyInstance();
      expect(_currentInterval).toEqual(expect.any(Number));
    });

    test('updating interval prop, updates internal interval ID', () => {
      const { _currentInterval } = lobbyInstance();
      mountedLobby().setProps({ refreshInterval: 10000 });
      expect(lobbyInstance()._currentInterval).not.toEqual(_currentInterval);
    });

    test('updating other props does not update interval ID', () => {
      const { _currentInterval } = lobbyInstance();
      mountedLobby().setProps({ debug: true });
      expect(lobbyInstance()._currentInterval).toEqual(_currentInterval);
    });
  });

  describe('matches list', () => {
    const spyClient = jest.fn();

    beforeEach(() => {
      saveCookie(
        'lobbyState',
        {
          phase: 'list',
          playerName: 'Bob',
        },
        { path: '/' }
      );
      lobby = renderClassComponent(Lobby, {
        gameComponents: components,
        clientFactory: spyClient.mockReturnValue(NullComponent),
      });
    });

    afterEach(() => {
      spyClient.mockReset();
      removeCookie('lobbyState', { path: '/' });
    });

    describe('creating a match', () => {
      beforeEach(() => {
        setMatches(mountedLobby(), [
          {
            matchID: 'matchID1',
            players: { '0': { id: 0 } },
            gameName: 'GameName1',
          },
        ]);
      });

      test('match with default number of players', () => {
        lobbyInstance().connection.create = spy;
        click(getButtonsByText(mountedLobby().container, 'Create')[0]);
        expect(spy).toHaveBeenCalledWith('GameName1', 3);
      });

      test('match with 2 players', () => {
        lobbyInstance().connection.create = spy;
        const selects = getSelects(mountedLobby().container);
        change(selects[0], '1');
        change(getSelects(mountedLobby().container)[1], '2');
        click(getButtonsByText(mountedLobby().container, 'Create')[0]);
        expect(spy).toHaveBeenCalledWith('GameName2', 2);
      });

      test('when server request fails', async () => {
        lobbyInstance().connection.create = spy.mockImplementation(() => {
          throw new Error('fail');
        });
        await actAsync(async () => {
          await lobbyInstance()._createMatch('GameName1', 3);
        });
        expect(getInstancesErrorText(mountedLobby().container)).not.toBe('');
      });

      test('when game has no boundaries on the number of players', () => {
        change(getSelects(mountedLobby().container)[0], '1');
        expect(getSelects(mountedLobby().container)[1].textContent).toBe(
          '1234'
        );
      });

      test('when game has boundaries on the number of players', () => {
        expect(getSelects(mountedLobby().container)[1].textContent).toBe('345');
      });
    });

    describe('joining a match', () => {
      beforeEach(() => {
        setMatches(mountedLobby(), [
          {
            matchID: 'matchID1',
            players: { '0': { id: 0 } },
            gameName: 'GameName1',
          },
          {
            matchID: 'matchID2',
            players: { '0': { id: 0, name: 'Bob' } },
            gameName: 'GameName1',
          },
        ]);
      });

      test('when match is empty', () => {
        lobbyInstance().connection.join = spy;
        click(
          getRows(mountedLobby().container)[0].querySelector(
            'button'
          ) as Element
        );
        expect(spy).toHaveBeenCalledWith('GameName1', 'matchID1', '0');
      });

      test('when match is full', () => {
        expect(getRows(mountedLobby().container)[1].textContent).toContain(
          'RUNNING'
        );
      });

      test('when server request fails', async () => {
        lobbyInstance().connection.join = spy.mockImplementation(() => {
          throw new Error('fail');
        });
        await actAsync(async () => {
          await lobbyInstance()._joinMatch('GameName1', 'matchID1', '0');
        });
        expect(getInstancesErrorText(mountedLobby().container)).not.toBe('');
      });
    });

    describe('leaving a match', () => {
      beforeEach(() => {
        setMatches(mountedLobby(), [
          {
            matchID: 'matchID1',
            players: {
              '0': { id: 0, name: 'Bob' },
              '1': { id: 1 },
            },
            gameName: 'GameName1',
          },
        ]);
      });

      test('shall leave a match', () => {
        lobbyInstance().connection.leave = spy;
        click(
          getRows(mountedLobby().container)[0].querySelector(
            'button'
          ) as Element
        );
        expect(spy).toHaveBeenCalledWith('GameName1', 'matchID1');
      });

      test('when server request fails', async () => {
        lobbyInstance().connection.leave = spy.mockImplementation(() => {
          throw new Error('fail');
        });
        await actAsync(async () => {
          await lobbyInstance()._leaveMatch('GameName1', 'matchID1');
        });
        expect(getInstancesErrorText(mountedLobby().container)).not.toBe('');
      });
    });

    describe('starting a game', () => {
      beforeEach(() => {
        setMatches(mountedLobby(), [
          {
            matchID: 'matchID1',
            players: {
              '0': { id: 0, name: 'Bob', credentials: 'SECRET1' },
              '1': { id: 1, name: 'Charly', credentials: 'SECRET2' },
            },
            gameName: 'GameName1',
          },
          {
            matchID: 'matchID2',
            players: { '0': { id: 0, name: 'Alice' } },
            gameName: 'GameName2',
          },
          {
            matchID: 'matchID3',
            players: { '0': { id: 0, name: 'Bob' } },
            gameName: 'GameName3',
          },
          {
            matchID: 'matchID4',
            players: { '0': { id: 0, name: 'Zoe' } },
            gameName: 'GameNameUnknown',
          },
        ]);
      });

      test('if player has joined the game', () => {
        lobbyInstance().connection.playerCredentials = 'SECRET1';
        click(
          getRows(mountedLobby().container)[0].querySelector(
            'button'
          ) as Element
        );
        expect(lobbyInstance().state.runningMatch).toEqual({
          app: NullComponent,
          matchID: 'matchID1',
          playerID: '0',
          credentials: 'SECRET1',
        });
        expect(spyClient).toHaveBeenCalledWith({
          game: components[0].game,
          board: components[0].board,
          multiplayer: expect.anything(),
          debug: false,
        });
      });

      test('if player is spectator', () => {
        click(
          getRows(mountedLobby().container)[1].querySelector(
            'button'
          ) as Element
        );
        expect(lobbyInstance().state.runningMatch).toEqual({
          app: NullComponent,
          credentials: undefined,
          matchID: 'matchID2',
          playerID: '0',
        });
      });

      test('if game is not supported', () => {
        click(
          getRows(mountedLobby().container)[3].querySelector(
            'button'
          ) as Element
        );
        expect(spy).not.toHaveBeenCalled();
        expect(getInstancesErrorText(mountedLobby().container)).not.toBe('');
      });

      test('if game is monoplayer', () => {
        click(
          getRows(mountedLobby().container)[2].querySelector(
            'button'
          ) as Element
        );
        expect(lobbyInstance().state.runningMatch).toEqual({
          app: NullComponent,
          credentials: undefined,
          matchID: 'matchID3',
          playerID: '0',
        });
      });
    });

    describe('exiting during game', () => {
      beforeEach(() => {
        setMatches(mountedLobby(), [
          {
            matchID: 'matchID1',
            players: {
              '0': { id: 0, name: 'Bob', credentials: 'SECRET1' },
              '1': { id: 1, name: 'Charly', credentials: 'SECRET2' },
            },
            gameName: 'GameName1',
          },
        ]);
      });

      test('reset game', () => {
        lobbyInstance().connection.playerCredentials = 'SECRET1';
        click(
          getRows(mountedLobby().container)[0].querySelector(
            'button'
          ) as Element
        );
        click(
          mountedLobby().container.querySelector(
            '#match-exit button'
          ) as HTMLButtonElement
        );
        expect(lobbyInstance().state.runningMatch).toEqual(null);
        expect(lobbyInstance().state.phase).toEqual('list');
      });
    });

    describe('custom renderer', () => {
      test('should render custom lobby ui', () => {
        lobby = renderClassComponent(Lobby, {
          gameComponents: [],
          renderer: () => <div>Foo</div>,
        });

        expect(lobby.container.innerHTML).toEqual('<div>Foo</div>');
      });

      test('should render custom lobby with games list', () => {
        const localComponents: any[] = [
          { game: { name: 'GameName1' } },
          { game: { name: 'GameName2' } },
        ];
        const CustomLobbyUI = ({ gameComponents }: any) => (
          <div>
            {gameComponents
              .map((gameComponent) => gameComponent.game.name)
              .join(',')}
          </div>
        );

        lobby = renderClassComponent(Lobby, {
          gameComponents: localComponents,
          renderer: ({ gameComponents }) => (
            <CustomLobbyUI gameComponents={gameComponents} />
          ),
        });

        expect(lobby.container.innerHTML).toEqual(
          '<div>GameName1,GameName2</div>'
        );
      });

      test('should change lobby phase when click on custom enter button', () => {
        const CustomLobbyUI = ({ onEnterLobby }: any) => (
          <button onClick={() => onEnterLobby('Alex')}>Enter</button>
        );

        lobby = renderClassComponent(Lobby, {
          gameComponents: [],
          renderer: ({ handleEnterLobby }) => (
            <CustomLobbyUI onEnterLobby={handleEnterLobby} />
          ),
        });
        click(lobby.container.querySelector('button') as HTMLButtonElement);

        expect((lobby.getInstance() as any).state.phase).toEqual('list');
        expect((lobby.getInstance() as any).state.playerName).toEqual('Alex');
      });
    });
  });
});
