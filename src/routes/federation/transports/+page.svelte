<script lang="ts">
  import { store } from "$lib/state.svelte";
  import { t, getLocale } from "$lib/i18n";
  import { AlertTriangle, Plus, Route, Trash2 } from "lucide-svelte";
  import PageLoader from "$lib/components/PageLoader.svelte";
  import Select from "$lib/components/Select.svelte";
  import ToggleSwitch from "$lib/components/ToggleSwitch.svelte";
  import {
    FEDERATION_TRANSPORTS,
    allBlocked,
    effectiveModes,
    inheritsAll,
    overrideModes,
    type FederationTransport,
    type OverrideMode,
    type OverrideModes,
  } from "$lib/federationTransport";

  let locale = $state(getLocale());
  function _(key: string, params?: Record<string, string>): string {
    void locale;
    return t(key, params);
  }
  $effect(() => {
    locale = getLocale();
  });

  let transports = $derived(store.federationSettings?.transports);
  let overrides = $derived(store.federationSettings?.transport_overrides ?? []);

  let showAdd = $state(false);
  let newDomain = $state("");
  let newModes = $state<OverrideModes>(overrideModes({}));

  async function handleAdd() {
    const domain = newDomain.trim();
    if (!domain || inheritsAll(newModes)) return;
    if (await store.setFederationTransportOverride(domain, { ...newModes })) {
      newDomain = "";
      newModes = overrideModes({});
      showAdd = false;
    }
  }

  async function changeMode(
    domain: string,
    name: FederationTransport,
    current: OverrideMode,
    event: Event,
  ) {
    const select = event.currentTarget as HTMLSelectElement;
    const mode = select.value as OverrideMode;
    // The server refused the change: show the stored mode again.
    if (!(await store.setFederationTransportOverride(domain, { [name]: mode }))) {
      select.value = current;
    }
  }

  function fmtDomain(d: string): string {
    return d.replace(/^\[(.*)\]$/, "$1");
  }
</script>

{#snippet modeOptions()}
  <option value="inherit">{_("fed.tr_inherit")}</option>
  <option value="allow">{_("fed.tr_allow")}</option>
  <option value="block">{_("fed.tr_block")}</option>
{/snippet}

<div class="tab-pane">
  {#if !transports}
    {#if store.federationSectionLoading}<PageLoader />{/if}
  {:else}
    <div class="section-bar">
      <span class="section-count">{_("fed.tr_global")}</span>
    </div>
    <p class="tr-hint">{_("fed.tr_global_hint")}</p>

    <div class="tr-global">
      {#each FEDERATION_TRANSPORTS as name (name)}
        <div class="tr-toggle">
          <span class="transport-tag {name}">{_(`fed.transport_${name}`)}</span>
          <ToggleSwitch
            checked={transports[name] === "allow"}
            disabled={store.busy}
            label={_(`fed.transport_${name}`)}
            onclick={() =>
              store.setFederationTransport(
                name,
                transports[name] === "allow" ? "block" : "allow",
              )}
          />
        </div>
      {/each}
    </div>

    {#if allBlocked(transports)}
      <div class="inactive-banner" role="alert">
        <AlertTriangle size={14} />
        <span>{_("fed.tr_all_blocked")}</span>
      </div>
    {/if}

    <div class="section-bar">
      <span class="section-count">{_("fed.tr_overrides")} ({overrides.length})</span>
      <button class="btn-add" onclick={() => (showAdd = !showAdd)}>
        <Plus size={12} />
        {_("fed.add_domain")}
      </button>
    </div>

    {#if showAdd}
      <div class="add-form">
        <div class="field">
          <label for="tr-domain">{_("fed.domain_label")}</label>
          <input
            id="tr-domain"
            type="text"
            bind:value={newDomain}
            placeholder={_("fed.domain_placeholder")}
          />
        </div>
        <div class="tr-modes">
          {#each FEDERATION_TRANSPORTS as name (name)}
            <label class="tr-mode" for="tr-new-{name}">
              <span>{_(`fed.transport_${name}`)}</span>
              <Select id="tr-new-{name}" bind:value={newModes[name]}>
                {@render modeOptions()}
              </Select>
            </label>
          {/each}
        </div>
        <div class="form-actions">
          <button class="btn-cancel" onclick={() => (showAdd = false)}>
            {_("action.cancel")}
          </button>
          <button
            class="btn-submit"
            onclick={handleAdd}
            disabled={store.busy || !newDomain.trim() || inheritsAll(newModes)}
          >
            {_("action.save")}
          </button>
        </div>
      </div>
    {/if}

    {#if overrides.length === 0}
      <div class="empty-state">
        <Route size={32} />
        <p>{_("fed.tr_no_overrides")}</p>
      </div>
    {:else}
      <div class="entry-list">
        {#each overrides as override (override.domain)}
          {@const modes = overrideModes(override)}
          {@const effective = effectiveModes(transports, override)}
          <div class="entry tr-entry">
            <div class="entry-info">
              <span class="domain-text">{fmtDomain(override.domain)}</span>
              <div class="tr-effective">
                <span>{_("fed.tr_effective")}:</span>
                {#each FEDERATION_TRANSPORTS as name (name)}
                  <span class="transport-tag {name}" class:tr-off={effective[name] === "block"}>
                    {_(`fed.transport_${name}`)}
                    {effective[name] === "allow" ? _("fed.tr_allow") : _("fed.tr_block")}
                  </span>
                {/each}
              </div>
            </div>
            <div class="tr-modes">
              {#each FEDERATION_TRANSPORTS as name (name)}
                <label class="tr-mode">
                  <span>{_(`fed.transport_${name}`)}</span>
                  <select
                    class="traffic-select"
                    value={modes[name]}
                    disabled={store.busy}
                    aria-label={_("fed.tr_mode_aria", {
                      transport: _(`fed.transport_${name}`),
                      domain: fmtDomain(override.domain),
                    })}
                    onchange={(e) => changeMode(override.domain, name, modes[name], e)}
                  >
                    {@render modeOptions()}
                  </select>
                </label>
              {/each}
              <button
                class="btn-delete tr-remove"
                disabled={store.busy}
                onclick={() =>
                  store.setFederationTransportOverride(override.domain, overrideModes({}))}
                aria-label={_("fed.tr_remove_aria", { domain: fmtDomain(override.domain) })}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  {/if}
</div>

<style>
  .tr-hint {
    margin: 0 0 0.5rem;
    font-size: 0.75rem;
    color: var(--color-text-2);
  }
  .tr-global,
  .tr-modes,
  .tr-effective {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .tr-global {
    gap: 1.5rem;
    margin-bottom: 1rem;
  }
  .tr-toggle {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .tr-mode {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.6875rem;
    color: var(--color-text-2);
  }
  .tr-entry {
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  .tr-effective {
    margin-top: 0.25rem;
    font-size: 0.6875rem;
    color: var(--color-text-2);
  }
  .tr-off {
    opacity: 0.6;
  }
  .tr-remove {
    align-self: flex-end;
    opacity: 1;
  }
</style>
