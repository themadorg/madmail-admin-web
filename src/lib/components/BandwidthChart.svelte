<script lang="ts">
  import type { BandwidthDay } from "$lib/api";
  import {
    byteTicks,
    categoryBytes,
    type BandwidthDirection,
  } from "$lib/bandwidth";

  interface Props {
    days: BandwidthDay[];
    categories: string[];
    direction: BandwidthDirection;
    label: string;
    categoryLabel: (name: string) => string;
    formatDay: (day: string) => string;
    formatBytes: (bytes: number) => string;
  }

  let {
    days,
    categories,
    direction,
    label,
    categoryLabel,
    formatDay,
    formatBytes,
  }: Props = $props();

  let active = $state<number | null>(null);

  let columns = $derived(
    days.map((entry) => ({
      day: entry.day,
      total: direction === "out" ? entry.bytes_out : entry.bytes_in,
      parts: categories
        .map((name, slot) => ({
          name,
          slot,
          bytes: categoryBytes(entry.by_category, name, direction),
        }))
        .filter((part) => part.bytes > 0),
    })),
  );
  let ticks = $derived(byteTicks(Math.max(0, ...columns.map((c) => c.total))));
  let top = $derived(ticks[ticks.length - 1].value);
  let current = $derived(active === null ? null : (columns[active] ?? null));

  function pick(event: PointerEvent) {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const index = Math.floor(
      ((event.clientX - box.left) / box.width) * columns.length,
    );
    active = Math.max(0, Math.min(columns.length - 1, index));
  }

  function onKey(event: KeyboardEvent) {
    const last = columns.length - 1;
    const from = active ?? last;
    if (event.key === "ArrowLeft") active = Math.max(0, from - 1);
    else if (event.key === "ArrowRight") active = Math.min(last, from + 1);
    else if (event.key === "Home") active = 0;
    else if (event.key === "End") active = last;
    else if (event.key === "Escape") active = null;
    else return;
    event.preventDefault();
  }
</script>

<!-- Time runs left to right in every language. -->
<div class="chart" dir="ltr">
  <div class="axis" aria-hidden="true">
    {#each ticks as tick (tick.value)}
      <span style="bottom: {(tick.value / top) * 100}%">{tick.label}</span>
    {/each}
  </div>

  <div class="main">
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div
      class="plot"
      role="application"
      aria-label={label}
      tabindex="0"
      onpointermove={pick}
      onpointerdown={pick}
      onpointerleave={() => (active = null)}
      onfocus={() => (active ??= columns.length - 1)}
      onblur={() => (active = null)}
      onkeydown={onKey}
    >
      {#each ticks as tick (tick.value)}
        <div class="grid-line" style="bottom: {(tick.value / top) * 100}%"></div>
      {/each}
      {#each columns as column, i (column.day)}
        <div class="slot" class:active={i === active}>
          <div class="stack" style="height: {(column.total / top) * 100}%">
            {#each column.parts as part (part.name)}
              <div class="part" data-slot={part.slot} style="flex-grow: {part.bytes}"></div>
            {/each}
          </div>
        </div>
      {/each}
    </div>

    <div class="days" aria-hidden="true">
      <span>{formatDay(columns[0]?.day ?? "")}</span>
      <span>{formatDay(columns[Math.floor((columns.length - 1) / 2)]?.day ?? "")}</span>
      <span>{formatDay(columns[columns.length - 1]?.day ?? "")}</span>
    </div>

    {#if current && active !== null}
      {@const at = ((active + 0.5) / columns.length) * 100}
      <div
        class="tip"
        role="status"
        style="left: {at}%; transform: translateX(-{at}%)"
      >
        <div class="tip-day">{formatDay(current.day)}</div>
        <div class="tip-total">{formatBytes(current.total)}</div>
        {#each current.parts as part (part.name)}
          <div class="tip-row">
            <i data-slot={part.slot}></i>
            <strong>{formatBytes(part.bytes)}</strong>
            <span>{categoryLabel(part.name)}</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .chart {
    display: flex;
    gap: 0.5rem;
    padding-top: 0.5rem;
  }

  .axis {
    position: relative;
    width: 3.5rem;
    height: 11rem;
    flex-shrink: 0;
  }

  .axis span {
    position: absolute;
    right: 0;
    transform: translateY(50%);
    white-space: nowrap;
    font-size: 0.6875rem;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: var(--th-text-2);
  }

  .main {
    position: relative;
    flex: 1;
    min-width: 0;
  }

  .plot {
    position: relative;
    display: flex;
    height: 11rem;
    touch-action: pan-y;
  }

  .plot:focus-visible {
    outline: 2px solid var(--th-accent);
    outline-offset: 2px;
  }

  .grid-line {
    position: absolute;
    inset-inline: 0;
    height: 1px;
    background: var(--th-border);
    opacity: 0.6;
  }

  .slot {
    position: relative;
    display: flex;
    flex: 1 1 0;
    min-width: 0;
    align-items: flex-end;
    justify-content: center;
    padding-inline: min(1px, 10%);
  }

  .slot.active {
    background: color-mix(in srgb, var(--th-text) 8%, transparent);
  }

  /* The first category sits on the baseline. */
  .stack {
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
    width: 100%;
    max-width: 24px;
    overflow: hidden;
    border-radius: 4px 4px 0 0;
  }

  .part {
    flex: 1 1 0;
    min-height: 0;
    background: var(--bw-series);
  }

  .days {
    display: flex;
    justify-content: space-between;
    margin-top: 0.375rem;
    font-size: 0.6875rem;
    color: var(--th-text-2);
  }

  .tip {
    position: absolute;
    bottom: calc(100% - 3rem);
    z-index: 10;
    padding: 0.5rem 0.625rem;
    white-space: nowrap;
    font-size: 0.75rem;
    pointer-events: none;
    color: var(--th-text);
    background: var(--th-surface-1);
    border: 1px solid var(--th-border);
    border-radius: 0.5rem;
    box-shadow: 0 4px 12px rgb(0 0 0 / 0.2);
  }

  .tip-day,
  .tip-row span {
    color: var(--th-text-2);
  }

  .tip-total {
    font-size: 0.875rem;
    font-weight: 600;
  }

  .tip-row {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }

  .tip-row i {
    width: 0.625rem;
    height: 2px;
    background: var(--bw-series);
  }
</style>
