/*
 * Copyright 2017 The boardgame.io Authors
 *
 * Use of this source code is governed by a MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 */

import type { ComponentType } from 'svelte';
import RawDebug from '../src/client/debug/Debug.svelte';

const Debug = RawDebug as unknown as ComponentType;

export { Debug };
