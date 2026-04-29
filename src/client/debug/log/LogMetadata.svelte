<script>
  let { metadata } = $props();
  const renderedMetadata = $derived(
    metadata !== undefined ? JSON.stringify(metadata, null, 4) : ''
  );
</script>

<div>{renderedMetadata}</div>
