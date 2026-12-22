<script lang="ts">
  import { store } from "$lib/state.svelte";
  import { t, getLocale } from "$lib/i18n";
  import { Clock, SearchX, ShieldCheck } from "lucide-svelte";
  import PageLoader from "$lib/components/PageLoader.svelte";
  import Select from "$lib/components/Select.svelte";

  let locale = $state(getLocale());
  function _(key: string, params?: Record<string, string>): string {
    void locale;
    return t(key, params);
  }
  $effect(() => {
    locale = getLocale();
  });

  let search = $state("");
  let failures = $derived.by(() => {
    const q = search.trim().toLowerCase();
    const all = store.federationFailures?.failures ?? [];
    return q ? all.filter((f) => f.domain.toLowerCase().includes(q)) : all;
  });

  /** A newer server may send a reason this version has no label for. */
  function reasonLabel(reason: string): string {
    const key = `fed.reason_${reason}`;
    const label = _(key);
    return label === key ? reason : label;
  }

  function fmtHour(ts: number): string {
    return new Date(ts * 1000).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
    });
  }

  function fmtDomain(d: string): string {
    return d.replace(/^\[(.*)\]$/, "$1");
  }
</script>

<div class="tab-pane">
  {#if !store.federationFailures}
    {#if store.federationSectionLoading}<PageLoader />{/if}
  {:else}
    <div class="section-bar">
      <span class="section-count">{_("fed.fail_hint")}</span>
      <label class="fail-window">
        <span>{_("fed.fail_window")}</span>
        <Select
          bind:value={store.federationFailuresHours}
          onchange={() => store.loadFederationFailures()}
        >
          <option value={24}>{_("fed.fail_24h")}</option>
          <option value={168}>{_("fed.fail_7d")}</option>
          <option value={720}>{_("fed.fail_30d")}</option>
        </Select>
      </label>
    </div>

    <div class="search-wrap">
      <input
        type="text"
        bind:value={search}
        placeholder={_("fed.fail_search")}
        aria-label={_("fed.fail_search")}
        class="search-input"
      />
    </div>

    {#if store.federationFailures.failures.length === 0}
      <div class="empty-state">
        <ShieldCheck size={32} />
        <p>{_("fed.fail_empty")}</p>
      </div>
    {:else if failures.length === 0}
      <div class="empty-state">
        <SearchX size={24} />
        <p>{_("fed.rule_no_results", { query: search })}</p>
      </div>
    {:else}
      <div class="entry-list">
        {#each failures as f (`${f.domain} ${f.reason}`)}
          <div class="entry">
            <div class="entry-info">
              <div class="entry-domain">
                <span class="domain-text">{fmtDomain(f.domain)}</span>
                <span class="fail-reason">{reasonLabel(f.reason)}</span>
              </div>
              <span class="entry-date">
                <Clock size={10} />
                {_("fed.fail_last")}: {fmtHour(f.last_hour)}
              </span>
            </div>
            <span class="stat-value danger">{f.count}</span>
          </div>
        {/each}
      </div>
    {/if}
  {/if}
</div>

<style>
  .fail-window {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.75rem;
    color: var(--color-text-2);
  }
  .fail-reason {
    font-size: 0.75rem;
    color: var(--color-text-2);
  }
</style>
