/*
 * Copyright 2017 The boardgame.io Authors
 *
 * Use of this source code is governed by a MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 */

// TODO: separate testing for TicTacToe from this overall test

import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { App } from './app';

const Grid = (n) => new Array(n).fill(null);

test('sanity', () => {
  const { container } = render(<App />);
  expect(container.querySelectorAll('#board td')).toHaveLength(9);
});

test('makeMove changes the game state', () => {
  const { container } = render(<App />);
  const cells = [...container.querySelectorAll('#board td')];

  expect(cells.map((cell) => cell.textContent || null)).toEqual(Grid(9));

  const moves = [0, 1];

  for (let id of moves) {
    fireEvent.click(cells[id]);
  }

  expect(cells.map((cell) => cell.textContent || null)).toEqual(
    ['0', '1'].concat(Grid(7))
  );
  expect(container.querySelector('#winner')).toBeNull();
});

test('clicked cells are inactive', () => {
  const { container } = render(<App />);
  const cells = [...container.querySelectorAll('#board td')];

  expect(cells[0].className).toBe('active');
  cells.forEach((cell) => fireEvent.click(cell));
  expect(cells[0].className).toBe('');
});

test('victory', () => {
  const { container } = render(<App />);
  const cells = [...container.querySelectorAll('#board td')];

  expect(cells.map((cell) => cell.textContent || null)).toEqual(Grid(9));
  expect(container.querySelector('#winner')).toBeNull();

  const moves = [0, 3, 1, 4, 2];

  for (let id of moves) {
    fireEvent.click(cells[id]);
  }

  expect(cells.map((cell) => cell.textContent || null)).toEqual(
    ['0', '0', '0', '1', '1'].concat(Grid(4))
  );
  expect(container.querySelector('#winner')?.textContent).toBe('Winner: 0');
});
