<script>
  let { bot } = $props();

  let values = $state({});

  $effect(() => {
    const nextValues = {};
    for (let [key, value] of Object.entries(bot.opts())) {
      nextValues[key] = value.value;
    }
    values = nextValues;
  });

  function OnChange() {
    for (let [key, value] of Object.entries(values)) {
      bot.setOpt(key, value);
    }
  }

  const makeID = (key) => 'ai-option-' + key;
</script>

<style>
  label {
    color: #666;
  }

  .option {
    margin-bottom: 20px;
  }

  .value {
    font-weight: bold;
    color: #000;
  }

  input[type='checkbox'] {
    vertical-align: middle;
  }
</style>

{#each Object.entries(bot.opts()) as [key, value]}
  <div class="option">
    <label for={makeID(key)}>{key}</label>

    {#if value.range}
      <span class="value">{values[key]}</span>
      <input id={makeID(key)} type=range bind:value={values[key]} min={value.range.min} max={value.range.max} onchange={OnChange}>
    {:else if typeof value.value === 'boolean'}
      <input id={makeID(key)} type=checkbox bind:checked={values[key]} onchange={OnChange}>
    {/if}
  </div>
{/each}
