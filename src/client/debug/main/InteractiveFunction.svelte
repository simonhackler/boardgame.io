<script>
  let {
    Activate,
    Deactivate,
    name,
    active,
    onsubmit,
    onerror,
  } = $props();
  let span = $state();
  let value = $state('');

  function Submit() {
    try {
      let argArray = new Function(`return [${value}]`)();
      onsubmit?.(argArray);
    } catch (error) {
      onerror?.(error);
    }
    value = '';
  }

  function OnKeyDown(e) {
    if (e.key == 'Enter') {
      e.preventDefault();
      Submit();
    }

    if (e.key == 'Escape') {
      e.preventDefault();
      Deactivate();
    }
  }

  function ActivateFromKeyboard(e) {
    if (e.key == 'Enter' || e.key == ' ') {
      e.preventDefault();
      Activate();
    }
  }

  $effect(() => {
    if (!span) return;
    if (active) {
      span.focus();
    } else {
      span.blur();
    }
  });
</script>

<style>
  .move {
    display: flex;
    flex-direction: row;
    cursor: pointer;
    margin-left: 10px;
    color: #666;
  }

  .move:hover {
    color: #333;
  }

  .move.active {
    color: #111;
    font-weight: bold;
  }

  .move-error {
    color: #a00;
    font-weight: bold;
  }

  .arg-field {
    outline: none;
    font-family: monospace;
  }
</style>

<div
  class="move"
  class:active
  onclick={Activate}
  onkeydown={(e) => {
    if (e.target === e.currentTarget) ActivateFromKeyboard(e);
  }}
  role="button"
  tabindex="0"
>
  <span>{name}</span>
  <span>(</span>
  <span
    class="arg-field"
    bind:this={span}
    bind:textContent={value}
    aria-label={`${name} arguments`}
    onfocus={Activate}
    onblur={Deactivate}
    onkeypress={(e) => e.stopPropagation()}
    onkeydown={OnKeyDown}
    role="textbox"
    tabindex="0"
    contenteditable="true"
  ></span>
  <span>)</span>
</div>
