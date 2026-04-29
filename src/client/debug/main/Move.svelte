<script>
  let { shortcut, name, fn } = $props();

  import Hotkey from './Hotkey.svelte';
  import InteractiveFunction from './InteractiveFunction.svelte';
  import * as logger from '../../../core/logger';
  import {getContext} from 'svelte';

  const {disableHotkeys} = getContext('hotkeys');

  let error = $state('');
  let active = $state(false);

  function Activate() {
    disableHotkeys.set(true);
    active = true;
  }

  function Deactivate() {
    disableHotkeys.set(false);
    error = '';
    active = false;
  }

  function Submit(args) {
    error = '';
    Deactivate();
    fn.apply(this, args);
  }

  function Error(message) {
    error = message;
    logger.error(message);
  }
</script>

<style>
  .move-error {
    color: #a00;
    font-weight: bold;
  }

  .wrapper {
    display: flex;
    flex-direction: row;
    align-items: center;
  }
</style>

<div>
  <div class="wrapper">
    <Hotkey value={shortcut} onPress={Activate} />
    <InteractiveFunction
      {Activate}
      {Deactivate}
      {name}
      {active}
      onsubmit={Submit}
      onerror={Error} />
  </div>
  {#if error}
    <span class="move-error">{error}</span>
  {/if}
</div>
