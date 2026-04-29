<script>
  let { metadata } = $props();

  import ArrowDownCircle from '../icons/ArrowDownCircle.svelte';

  let nodes = $state([]);
  let preview = $state(null);

  import Table from './Table.svelte';

  $effect(() => {
    nodes = [{ node: metadata }];
  });

  function SelectNode({ node, selectedIndex }, i) {
    preview = null;
    nodes[i].selectedIndex = selectedIndex;
    nodes = [...nodes.slice(0, i + 1), { node }];
  }

  function PreviewNode({ node }, i) {
    preview = node;
  }
</script>

<style>
.visualizer {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 50px;
}

.preview {
  opacity: 0.5;
}

.icon {
  color: #777;
  width: 32px;
  height: 32px;
  margin-bottom: 20px;
}
</style>

<div class="visualizer">
  {#each nodes as { node, selectedIndex }, i}
    {#if i !== 0}
    <div class="icon">
      <ArrowDownCircle />
    </div>
    {/if}

    <section>
      {#if i === nodes.length - 1}
        <Table onselect={detail => SelectNode(detail, i)}
               onpreview={detail => PreviewNode(detail, i)}
               root={node}/>
      {:else}
        <Table onselect={detail => SelectNode(detail, i)}
          root={node}
          selectedIndex={selectedIndex}/>
      {/if}
    </section>
  {/each}

  {#if preview}
    <div class="icon">
      <ArrowDownCircle />
    </div>

    <section class="preview">
      <Table root={preview}/>
    </section>
  {/if}
</div>
