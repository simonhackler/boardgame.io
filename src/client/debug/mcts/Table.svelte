<script>
  let {
    root,
    selectedIndex = null,
    onselect,
    onpreview,
  } = $props();

  import Action from './Action.svelte';

  let children = $derived(
    [...root.children].sort((a, b) => (a.visits < b.visits ? 1 : -1)).slice(0, 50)
  );

  function Select(node, i) {
    onselect?.({ node, selectedIndex: i });
  }

  function Preview(node, i) {
    if (selectedIndex === null) {
      onpreview?.({ node });
    }
  }

  function SelectFromKeyboard(event, child, i) {
    if (event.key == 'Enter' || event.key == ' ') {
      event.preventDefault();
      Select(child, i);
    }
  }
</script>

<style>
  table {
    font-size: 12px;
    border-collapse: collapse;
    border: 1px solid #ddd;
    padding: 0;
  }

  tr {
    cursor: pointer;
  }

  tr:hover td {
    background: #eee;
  }

  tr.selected td {
    background: #eee;
  }

  td {
    padding: 10px;
    height: 10px;
    line-height: 10px;
    font-size: 12px;
    border: none;
  }

  th {
    background: #888;
    color: #fff;
    padding: 10px;
    text-align: center;
  }
</style>

<table>
  <thead>
    <tr>
      <th>Value</th>
      <th>Visits</th>
      <th>Action</th>
    </tr>
  </thead>

  <tbody>
  {#each children as child, i (i)}
    <tr class:clickable={children.length > 0}
        class:selected={i === selectedIndex}
        onblur={() => Preview(null, i)}
        onclick={() => Select(child, i)}
        onfocus={() => Preview(child, i)}
        onkeydown={(event) => SelectFromKeyboard(event, child, i)}
        onmouseout={() => Preview(null, i)}
        onmouseover={() => Preview(child, i)}
        role="button"
        tabindex="0">
      <td>{child.value}</td>
      <td>{child.visits}</td>
      <td><Action action={child.parentAction}/></td>
    </tr>
  {/each}
  </tbody>
</table>
