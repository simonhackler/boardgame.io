<script>
  let { value } = $props();

  let rendered = $derived(JSON.stringify(value, null, 2));
</script>

<style>
  pre {
    font-family: var(--json-tree-font-family, monospace);
    font-size: var(--json-tree-font-size, 14px);
    margin: 0;
    overflow-x: auto;
    white-space: pre-wrap;
  }
</style>

<pre>{rendered}</pre>
