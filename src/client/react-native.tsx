/*
 * Copyright 2017 The boardgame.io Authors
 *
 * Use of this source code is governed by a MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 */

import React from 'react';
import PropTypes from 'prop-types';
import { Client as RawClient } from './client';
import type { ClientOpts, ClientState, _ClientImpl } from './client';

type WrappedBoardDelegates = 'matchID' | 'playerID' | 'credentials';

type WrappedBoardProps = Pick<ClientOpts, WrappedBoardDelegates>;

type ExposedClientProps<G = unknown> = ClientState<G> & {
  events: _ClientImpl<G>['events'];
  matchData: _ClientImpl<G>['matchData'];
  matchID: string;
  moves: _ClientImpl<G>['moves'];
  playerID: WrappedBoardProps['playerID'];
  redo: _ClientImpl<G>['redo'];
  reset: _ClientImpl<G>['reset'];
  sendChatMessage: _ClientImpl<G>['sendChatMessage'];
  step?: () => void;
  undo: _ClientImpl<G>['undo'];
  chatMessages: _ClientImpl<G>['chatMessages'];
  isMultiplayer: boolean;
};

export type BoardProps<G = unknown> = ExposedClientProps<G>;

type ReactNativeClientOpts<
  G = unknown,
  P extends BoardProps<G> = BoardProps<G>,
  PluginAPIs extends Record<string, unknown> = Record<string, unknown>,
> = Omit<ClientOpts<G, PluginAPIs>, WrappedBoardDelegates> & {
  board?: React.ComponentType<P>;
  loading?: React.ComponentType;
};

/**
 * Client
 *
 * boardgame.io React Native client.
 *
 * @param {...object} game - The return value of `Game`.
 * @param {...object} numPlayers - The number of players.
 * @param {...object} board - The React component for the game.
 * @param {...object} loading - (optional) The React component for the loading state.
 * @param {...object} multiplayer - Set to a falsy value or a transportFactory, e.g., SocketIO()
 * @param {...object} enhancer - Optional enhancer to send to the Redux store
 *
 * Returns:
 *   A React Native component that wraps board and provides an
 *   API through props for it to interact with the framework
 *   and dispatch actions such as MAKE_MOVE.
 */
export function Client<
  G = unknown,
  P extends BoardProps<G> = BoardProps<G>,
  PluginAPIs extends Record<string, unknown> = Record<string, unknown>,
>(opts: ReactNativeClientOpts<G, P, PluginAPIs>) {
  const { game, numPlayers, board, multiplayer, enhancer } = opts;
  let { loading } = opts;

  // Component that is displayed before the client has synced
  // with the game master.
  if (loading === undefined) {
    const Loading = () => <></>;
    loading = Loading;
  }

  /*
   * WrappedBoard
   *
   * The main React component that wraps the passed in
   * board component and adds the API to its props.
   */
  type AdditionalProps = Omit<P, keyof BoardProps<G>>;

  return class WrappedBoard extends React.Component<
    WrappedBoardProps & AdditionalProps
  > {
    client: _ClientImpl<G>;
    unsubscribe?: () => void;

    static propTypes = {
      // The ID of a game to connect to.
      // Only relevant in multiplayer.
      matchID: PropTypes.string,
      // The ID of the player associated with this client.
      // Only relevant in multiplayer.
      playerID: PropTypes.string,
      // This client's authentication credentials.
      // Only relevant in multiplayer.
      credentials: PropTypes.string,
    };

    static defaultProps = {
      matchID: 'default',
      playerID: null,
      credentials: null,
    };

    constructor(props: WrappedBoardProps & AdditionalProps) {
      super(props);

      this.client = RawClient({
        game,
        numPlayers,
        multiplayer,
        matchID: props.matchID,
        playerID: props.playerID,
        credentials: props.credentials,
        debug: false,
        enhancer,
      });
    }

    componentDidMount() {
      this.unsubscribe = this.client.subscribe(() => this.forceUpdate());
      this.client.start();
    }

    componentWillUnmount() {
      this.client.stop();
      this.unsubscribe?.();
    }

    componentDidUpdate(prevProps: WrappedBoardProps & AdditionalProps) {
      if (prevProps.matchID != this.props.matchID) {
        this.client.updateMatchID(this.props.matchID);
      }
      if (prevProps.playerID != this.props.playerID) {
        this.client.updatePlayerID(this.props.playerID);
      }
      if (prevProps.credentials != this.props.credentials) {
        this.client.updateCredentials(this.props.credentials);
      }
    }

    render() {
      let _board = null;

      const state = this.client.getState();

      if (state === null) {
        return React.createElement(loading);
      }

      const { matchID, playerID, ...rest } = this.props;
      const clientWithStep = this.client as _ClientImpl<G> & {
        step?: () => void;
      };

      if (board) {
        _board = React.createElement(board, {
          ...state,
          ...(rest as AdditionalProps),
          matchID,
          playerID,
          isMultiplayer: !!multiplayer,
          moves: this.client.moves,
          events: this.client.events,
          step: clientWithStep.step,
          reset: this.client.reset,
          undo: this.client.undo,
          redo: this.client.redo,
          matchData: this.client.matchData,
          sendChatMessage: this.client.sendChatMessage,
          chatMessages: this.client.chatMessages,
        } as P);
      }

      return _board;
    }
  };
}
