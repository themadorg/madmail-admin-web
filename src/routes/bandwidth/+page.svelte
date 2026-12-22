<script lang="ts">
  import { store } from "$lib/state.svelte";
  import { t, getLocale } from "$lib/i18n";
  import { ArrowDown, ArrowUp, ChartColumn, Search, X } from "lucide-svelte";
  import BandwidthChart from "$lib/components/BandwidthChart.svelte";
  import PageLoader from "$lib/components/PageLoader.svelte";
  import Select from "$lib/components/Select.svelte";
  import {
    bandwidthCategories,
    categoryBytes,
    fillBandwidthDays,
    formatBandwidthDate,
    isolateLtr,
    type BandwidthDirection,
  } from "$lib/bandwidth";
  import type { BandwidthByCategory } from "$lib/api";
  import "./bandwidth.css";

  let locale = $state(getLocale());
  function _(key: string, params?: Record<string, string>): string {
    void locale;
    return t(key, params);
  }
  $effect(() => {
    locale = getLocale();
  });

  const DAY_OPTIONS = [7, 30, 90];
  const MAX_USERS = 500;

  let direction = $state<BandwidthDirection>("out");
  let account = $state(store.bandwidthUsername);

  let site = $derived(store.bandwidth);
  let users = $derived(store.bandwidthUsers);
  let categories = $derived(bandwidthCategories(site?.by_category ?? {}));
  let days = $derived(
    site ? fillBandwidthDays(site.days, site.since, store.bandwidthLoadedDays) : [],
  );
  let hasDays = $derived(
    days.some((d) => (direction === "out" ? d.bytes_out : d.bytes_in) > 0),
  );

  function categoryLabel(name: string): string {
    const key = `bw.cat_${name}`;
    const label = _(key);
    // A type this version has no text for.
    return label === key ? name : label;
  }

  function fmtBytes(bytes: number): string {
    return isolateLtr(store.fmtBytes(bytes));
  }

  function fmtDay(day: string): string {
    return formatBandwidthDate(day, locale, { month: "short", day: "numeric" });
  }

  function fmtMonth(month: string): string {
    return formatBandwidthDate(month, locale, { month: "long", year: "numeric" });
  }

  /** Where an account's traffic came from, largest first. */
  function breakdown(byCategory: BandwidthByCategory): string {
    return bandwidthCategories(byCategory)
      .map((name) => ({
        name,
        bytes:
          categoryBytes(byCategory, name, "in") +
          categoryBytes(byCategory, name, "out"),
      }))
      .filter((c) => c.bytes > 0)
      .sort((a, b) => b.bytes - a.bytes)
      .map((c) => `${categoryLabel(c.name)} ${fmtBytes(c.bytes)}`)
      .join(" · ");
  }

  function findAccount(event: SubmitEvent) {
    event.preventDefault();
    store.bandwidthUsername = account.trim();
    void store.loadBandwidthUsers();
  }

  function clearAccount() {
    account = "";
    store.bandwidthUsername = "";
    void store.loadBandwidthUsers();
  }

  function showMore() {
    store.bandwidthUsersLimit = MAX_USERS;
    void store.loadBandwidthUsers();
  }
</script>

{#if store.bandwidthSupported === false}
  <div class="ui-card ui-card--rounded p-6 text-center text-sm text-text-2">
    {_("bw.unsupported")}
  </div>
{:else if !site}
  {#if store.bandwidthLoading}<PageLoader />{/if}
{:else}
  <div class="bandwidth space-y-4">
    <section>
      <h2 class="text-sm font-medium mb-1">
        {_("bw.month_title", { month: fmtMonth(site.month) })}
      </h2>
      <p class="text-xs text-text-2 mb-3">{_(site.by_category.turn_relay ? "bw.hint_calls" : "bw.hint")}</p>

      <div class="grid grid-cols-2 gap-3 mb-3">
        <div class="ui-card ui-card--rounded p-3">
          <div class="flex items-center gap-1.5 text-text-2 text-xs mb-1">
            <ArrowUp size={12} />{_("bw.sent")}
          </div>
          <div class="text-xl font-semibold">{fmtBytes(site.bytes_out)}</div>
        </div>
        <div class="ui-card ui-card--rounded p-3">
          <div class="flex items-center gap-1.5 text-text-2 text-xs mb-1">
            <ArrowDown size={12} />{_("bw.received")}
          </div>
          <div class="text-xl font-semibold">{fmtBytes(site.bytes_in)}</div>
        </div>
      </div>

      <div class="ui-card ui-card--rounded overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>{_("bw.category")}</th>
              <th class="num">{_("bw.sent")}</th>
              <th class="num">{_("bw.received")}</th>
            </tr>
          </thead>
          <tbody>
            {#each categories as name (name)}
              <tr>
                <td>{categoryLabel(name)}</td>
                <td class="num">{fmtBytes(categoryBytes(site.by_category, name, "out"))}</td>
                <td class="num">{fmtBytes(categoryBytes(site.by_category, name, "in"))}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>

    <section>
      <div class="bar">
        <h2 class="text-sm font-medium">{_("bw.daily")}</h2>
        <div class="controls">
          <label class="sr-only" for="bw-days">{_("bw.period")}</label>
          <Select
            id="bw-days"
            bind:value={store.bandwidthDays}
            onchange={() => store.loadBandwidth()}
          >
            {#each DAY_OPTIONS as n (n)}
              <option value={n}>{_("bw.last_days", { n: String(n) })}</option>
            {/each}
          </Select>
          <label class="sr-only" for="bw-direction">{_("bw.direction")}</label>
          <Select id="bw-direction" bind:value={direction}>
            <option value="out">{_("bw.sent")}</option>
            <option value="in">{_("bw.received")}</option>
          </Select>
        </div>
      </div>

      <div class="ui-card ui-card--rounded p-3" class:stale={store.bandwidthLoading}>
        {#if hasDays}
          <ul class="legend">
            {#each categories as name, slot (name)}
              <li><i data-slot={slot}></i>{categoryLabel(name)}</li>
            {/each}
          </ul>
          <BandwidthChart
            {days}
            {categories}
            {direction}
            label={_("bw.chart_label", {
              direction: _(direction === "out" ? "bw.sent" : "bw.received"),
            })}
            {categoryLabel}
            formatDay={fmtDay}
            formatBytes={fmtBytes}
          />
          <details class="mt-3 text-xs">
            <summary class="cursor-pointer text-text-2">{_("bw.show_table")}</summary>
            <div class="day-table">
              <table>
                <thead>
                  <tr>
                    <th>{_("bw.day")}</th>
                    {#each categories as name (name)}
                      <th class="num">{categoryLabel(name)}</th>
                    {/each}
                    <th class="num">{_("bw.total")}</th>
                  </tr>
                </thead>
                <tbody>
                  {#each [...site.days].reverse() as d (d.day)}
                    <tr>
                      <td dir="ltr">{d.day}</td>
                      {#each categories as name (name)}
                        <td class="num">
                          {fmtBytes(categoryBytes(d.by_category, name, direction))}
                        </td>
                      {/each}
                      <td class="num">
                        {fmtBytes(direction === "out" ? d.bytes_out : d.bytes_in)}
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </details>
        {:else}
          <div class="empty"><ChartColumn size={28} />{_("bw.no_days")}</div>
        {/if}
      </div>
    </section>

    <section>
      <div class="bar">
        <h2 class="text-sm font-medium">{_("bw.accounts")}</h2>
        <div class="controls">
          <label class="sr-only" for="bw-month">{_("bw.month")}</label>
          <Select
            id="bw-month"
            bind:value={store.bandwidthMonth}
            onchange={() => store.loadBandwidthUsers()}
          >
            <option value="current">{_("bw.this_month")}</option>
            <option value="previous">{_("bw.last_month")}</option>
          </Select>
          <form class="find" onsubmit={findAccount}>
            <input
              type="text"
              bind:value={account}
              placeholder={_("bw.find_placeholder")}
              aria-label={_("bw.find_placeholder")}
              autocapitalize="off"
              spellcheck="false"
            />
            {#if store.bandwidthUsername}
              <button type="button" onclick={clearAccount} aria-label={_("bw.clear")}>
                <X size={13} />
              </button>
            {/if}
            <button type="submit" disabled={!account.trim()} aria-label={_("bw.find")}>
              <Search size={13} />
            </button>
          </form>
        </div>
      </div>
      <p class="text-xs text-text-2 mb-3">{_("bw.accounts_hint")}</p>

      {#if users}
        <div
          class="ui-card ui-card--rounded overflow-x-auto"
          class:stale={store.bandwidthUsersLoading}
        >
          {#if users.users.length === 0}
            <div class="empty">
              {_(store.bandwidthUsername ? "bw.no_account" : "bw.no_accounts")}
            </div>
          {:else}
            <table>
              <thead>
                <tr>
                  <th>{_("bw.account")}</th>
                  <th class="num">{_("bw.sent")}</th>
                  <th class="num">{_("bw.received")}</th>
                  <th class="num">{_("bw.total")}</th>
                </tr>
              </thead>
              <tbody>
                {#each users.users as user (user.username)}
                  <tr>
                    <td>
                      <div class="name"><bdi>{user.username}</bdi></div>
                      <div class="text-text-2 text-[11px]">{breakdown(user.by_category)}</div>
                    </td>
                    <td class="num">{fmtBytes(user.bytes_out)}</td>
                    <td class="num">{fmtBytes(user.bytes_in)}</td>
                    <td class="num">{fmtBytes(user.bytes_out + user.bytes_in)}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
        </div>
        {#if !store.bandwidthUsername && users.total_users > users.users.length}
          <div class="flex items-center justify-between mt-2 text-xs text-text-2">
            <span>
              {_("bw.showing", {
                shown: String(users.users.length),
                total: String(users.total_users),
              })}
            </span>
            {#if store.bandwidthUsersLimit < MAX_USERS}
              <button
                class="text-accent"
                disabled={store.bandwidthUsersLoading}
                onclick={showMore}
              >
                {_("bw.show_more")}
              </button>
            {/if}
          </div>
        {/if}
      {:else if store.bandwidthUsersLoading}
        <PageLoader />
      {/if}
    </section>
  </div>
{/if}

<style>
  .bar,
  .controls,
  .find {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .bar {
    flex-wrap: wrap;
    justify-content: space-between;
    margin-bottom: 0.5rem;
  }

  .controls {
    flex-wrap: wrap;
  }

  .find input {
    width: 13rem;
    padding: 0.5rem;
    font-size: 0.75rem;
    line-height: 1.25rem;
    color: var(--th-text);
    background: var(--th-surface);
    border: 1px solid var(--th-border);
    border-radius: 0.5rem;
  }

  .find button {
    padding: 0.5rem;
    color: var(--th-text-2);
  }

  .find button:disabled {
    opacity: 0.4;
  }

  table {
    width: 100%;
    font-size: 0.75rem;
  }

  th {
    font-weight: 500;
    text-align: start;
    color: var(--th-text-2);
  }

  th,
  td {
    padding: 0.5rem 0.75rem;
  }

  tbody tr {
    border-top: 1px solid var(--th-border);
  }

  .num {
    text-align: end;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .name {
    overflow-wrap: anywhere;
  }

  .day-table {
    max-height: 20rem;
    margin-top: 0.5rem;
    overflow: auto;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.875rem;
    margin-bottom: 0.5rem;
    font-size: 0.75rem;
    color: var(--th-text-2);
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }

  .legend i {
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 2px;
    background: var(--bw-series);
  }

  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    padding: 2rem 1rem;
    font-size: 0.8125rem;
    color: var(--th-text-2);
  }

  .stale {
    opacity: 0.6;
  }
</style>
