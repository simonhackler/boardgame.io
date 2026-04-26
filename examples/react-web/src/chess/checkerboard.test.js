/*
 * Copyright 2018 The boardgame.io Authors
 *
 * Use of this source code is governed by a MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 */

import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { Checkerboard } from './checkerboard';
import { algebraicToCartesian } from './checkerboard';
import { Token } from 'boardgame.io/ui';

test('render squares correctly', () => {
  const { container } = render(<Checkerboard />);
  expect(container.querySelectorAll('rect')).toHaveLength(64);
});

test('position', () => {
  const { container } = render(
    <Checkerboard>
      <Token square="b5">
        <circle r="0.25" fill="red" />
      </Token>
    </Checkerboard>
  );
  expect(container.innerHTML).toContain('translate(1, 3)');
});

test('click', () => {
  const onClick = jest.fn();
  const { container } = render(<Checkerboard onClick={onClick} />);
  fireEvent.click(container.querySelectorAll('rect')[5]);
  expect(onClick).toHaveBeenCalledWith({ square: 'a3' });
});

test('invalid square', () => {
  expect(() => algebraicToCartesian('*1')).toThrow(
    'Invalid square provided: *1'
  );
});

test('colorMap', () => {
  const { container } = render(
    <Checkerboard highlightedSquares={{ a5: 'blue' }} />
  );
  expect(container.querySelectorAll('rect')[3].getAttribute('style')).toContain(
    'blue'
  );
});
