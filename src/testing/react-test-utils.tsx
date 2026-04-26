/*
 * Copyright 2026 The boardgame.io Authors
 *
 * Use of this source code is governed by a MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 */

import React from 'react';
import {
  act,
  fireEvent,
  render as testingLibraryRender,
} from '@testing-library/react';

type RenderResult = {
  container: HTMLElement;
  rerender: (ui: React.ReactElement) => void;
  unmount: () => void;
};

export function render(ui: React.ReactElement): RenderResult {
  const view = testingLibraryRender(ui);

  const rerender = (nextUi: React.ReactElement) => {
    view.rerender(nextUi);
  };

  const unmount = () => {
    view.unmount();
  };

  return {
    container: view.container,
    rerender,
    unmount,
  };
}

export function renderClassComponent<
  P,
  T extends React.Component<P, unknown> = React.Component<P, unknown>
>(Component: React.ComponentClass<P>, initialProps: P) {
  let props = initialProps;
  const ref = React.createRef<T>();

  const createElement = () =>
    React.createElement(Component, {
      ...(props as P),
      ref,
    } as unknown as P);

  const view = render(createElement());

  return {
    ...view,
    getInstance: () => ref.current,
    setProps: (nextProps: Partial<P>) => {
      props = { ...props, ...nextProps };
      view.rerender(createElement());
    },
  };
}

export async function actAsync(callback: () => Promise<void>) {
  await act(async () => {
    await callback();
  });
}

export function click(element: Element) {
  fireEvent.click(element);
}

export function change(
  element: HTMLInputElement | HTMLSelectElement,
  value: string
) {
  fireEvent.change(element, { target: { value } });
}

export function keyPress(element: Element, key: string) {
  fireEvent.keyPress(element, { key });
}
