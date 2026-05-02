<script>
  let {
    client,
    clientManager,
    debuggableClients = [],
    ToggleVisibility,
  } = $props();

  import { JsonViewer } from '@kaifronsdal/svelte-json-viewer';
  import ClientSwitcher from './ClientSwitcher.svelte';
  import Move from './Move.svelte';
  import Controls from './Controls.svelte';
  import PlayerInfo from './PlayerInfo.svelte';
  import { AssignShortcuts } from '../utils/shortcuts';

  function SanitizeCtx(ctx) {
    let r = {};
    for (const key in ctx) {
      if (!key.startsWith('_')) {
        r[key] = ctx[key];
      }
    }
    return r;
  }

  let managerState = $derived($clientManager);
  let activeClient = $derived(managerState.client ?? client);
  let playerID = $derived(managerState.client?.playerID ?? client.playerID);
  let moves = $derived(managerState.client?.moves ?? client.moves);
  let events = $derived(managerState.client?.events ?? client.events);
  let ctx = $derived($client?.ctx ?? {});
  let G = $derived($client?.G ?? {});
  let shortcuts = $derived(AssignShortcuts(moves, 'mlia'));
</script>

<style>
  .tree :global(.json-viewer) {
    background: transparent;
    border: 0;
    font-size: 14px;
    padding: 0;
  }

  .label {
    margin-bottom: 0;
    text-transform: none;
  }

  h3 {
    text-transform: uppercase;
  }

  ul {
    padding-left: 0;
  }

  li {
    list-style: none;
    margin: 0;
    margin-bottom: 5px;
  }
</style>

<section>
  <h3>Controls</h3>
  <Controls client={activeClient} {ToggleVisibility} />
</section>

<section>
  <h3>Players</h3>
  <PlayerInfo
    onchange={({ playerID }) => clientManager.switchPlayerID(playerID)}
    ctx={ctx}
    playerID={playerID}
  />
</section>

<section>
  <h3>Moves</h3>
  <ul>
    {#each Object.entries(moves) as [name, fn] (name)}
    <li>
      <Move shortcut={shortcuts[name]} {fn} {name} />
    </li>
    {/each}
  </ul>
</section>

<section>
  <h3>Events</h3>

  <ul>
  {#if ctx.activePlayers && events.endStage}
    <li>
      <Move name="endStage" shortcut={7} fn={events.endStage} />
    </li>
  {/if}
  {#if events.endTurn}
    <li>
      <Move name="endTurn" shortcut={8} fn={events.endTurn} />
    </li>
  {/if}
  {#if ctx.phase && events.endPhase}
    <li>
      <Move name="endPhase" shortcut={9} fn={events.endPhase} />
    </li>
  {/if}
  </ul>
</section>

<section class="tree">
  <h3 class="label">G</h3>
  <JsonViewer value={G} inlineShortContainers={40} collapseStringsAfterLength={80} />
</section>

<section class="tree">
  <h3 class="label">ctx</h3>
  <JsonViewer
    value={SanitizeCtx(ctx)}
    inlineShortContainers={40}
    collapseStringsAfterLength={80}
  />
</section>

<ClientSwitcher {clientManager} client={activeClient} {playerID} {debuggableClients} />
