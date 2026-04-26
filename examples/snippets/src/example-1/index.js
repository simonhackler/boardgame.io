import React from 'react';
import { createRoot } from 'react-dom/client';
import { Client } from 'boardgame.io/react';
import { Debug } from 'boardgame.io/debug';

const TicTacToe = {
  setup: () => ({ cells: Array(9).fill(null) }),

  moves: {
    clickCell({ G, playerID }, id) {
      G.cells[id] = playerID;
    },
  },
};

const App = Client({ game: TicTacToe, debug: { impl: Debug } });

const root = createRoot(document.getElementById('app'));
root.render(<App />);
