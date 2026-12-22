<script lang="ts">
  import { api } from "$lib/api";
  import { store } from "$lib/state.svelte";
  import { t, getLocale } from "$lib/i18n";
  import { Pencil, RotateCcw, Dice5 } from "lucide-svelte";
  import ToggleSwitch from "$lib/components/ToggleSwitch.svelte";
  import Select from "$lib/components/Select.svelte";
  import OperatorWebhooks from "$lib/components/OperatorWebhooks.svelte";
  import UnifiedPush from "$lib/components/UnifiedPush.svelte";
  import PageLoader from "$lib/components/PageLoader.svelte";

  function randomPath(): string {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let s = "/";
    for (let i = 0; i < 16; i++)
      s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function randomPassword(): string {
    const chars =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let s = "";
    for (let i = 0; i < 16; i++)
      s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  let locale = $state(getLocale());
  let webmailDevOrigin = $state(
    typeof location !== "undefined" ? location.origin : "http://127.0.0.1:5173",
  );
  function _(key: string, params?: Record<string, string>): string {
    void locale;
    return t(key, params);
  }

  let editingProxy = $state(false);
  let proxyUrl = $state("");
  async function saveProxy(event: SubmitEvent) {
    event.preventDefault();
    if (isWorking || !store.settings) return;
    store.busy = true;
    try {
      const result = await api.configurePush(store.cfg(), proxyUrl.trim());
      if (result.error || !result.data) {
        store.notify(result.error || _("push.unsupported"), "err");
        return;
      }
      store.settings.push_notify_url = result.data.notify_url;
      if (store.overview?.push) store.overview.push.notify_url = result.data.notify_url;
      editingProxy = false;
    } finally {
      store.busy = false;
    }
  }

  let isWorking = $derived(store.refreshing || store.busy || store.reloading);

</script>

{#if store.settings}
  <OperatorWebhooks />
  <UnifiedPush />
  {#snippet toggleRow(
    label: string,
    resource: string,
    current: string,
    onLabel: string,
  )}
    <div
      class="ui-card ui-card--rounded ui-card-row"
    >
      <div>
        <div class="text-sm font-medium">{label}</div>
        <div class="text-xs text-text-2 font-mono">{resource}</div>
        {#if store.isProtected(store.protectedResource(resource))}
          <p class="text-xs text-warning">Read-only: {store.configurationSource(store.protectedResource(resource))?.source}</p>
        {/if}
      </div>
      <ToggleSwitch
        checked={current === onLabel}
        disabled={isWorking || store.isProtected(store.protectedResource(resource))}
        label={label}
        onclick={() => store.toggleService(resource, current)}
      />
    </div>
  {/snippet}

  {#snippet sharedPortRow(proto: "imap" | "smtp", enabled: boolean)}
    <div class="ui-card ui-card--rounded ui-card-row items-start gap-3">
      <div class="min-w-0 flex-1">
        <div class="text-sm font-medium">{_(`svc.shared_port_${proto}`)}</div>
        <div class="text-xs text-text-2 font-mono">
          /admin/settings/shared_port_{proto}
        </div>
        <p class="text-[10px] text-text-2 leading-snug mt-1">
          {_(`svc.shared_port_${proto}_hint`)}
        </p>
      </div>
      <ToggleSwitch
        checked={enabled}
        disabled={isWorking || store.isProtected(`shared_port_${proto}`)}
        label={_(`svc.shared_port_${proto}`)}
        onclick={() => store.toggleSharedPort(proto)}
      />
    </div>
  {/snippet}

  {#snippet editableRow(
    key: string,
    label: string,
    fallback: string,
    inputType: string,
  )}
    <div
      class="ui-card ui-card--rounded ui-card-row gap-3"
    >
      <div class="min-w-0 flex-1">
        <div class="text-sm font-medium">{label}</div>
        {#if store.isProtected(key)}
          <p class="text-xs text-warning">Read-only: {store.configurationSource(key)?.source}. Change that source and restart the service.</p>
        {/if}
        {#if store.editingField === key && !store.isProtected(key)}
          <div class="flex gap-2 mt-1.5">
            {#if inputType === "number"}
              <input
                type="number"
                bind:value={store.editValue}
                min="1"
                max="65535"
                class="w-28 px-2 py-1 bg-surface border border-border rounded text-xs text-text outline-none focus:border-accent"
              />
            {:else}
              <input
                type="text"
                bind:value={store.editValue}
                class="flex-1 px-2 py-1 bg-surface border border-border rounded text-xs text-text outline-none focus:border-accent"
              />
              {#if key === "admin_path"}
                <button
                  onclick={() => (store.editValue = randomPath())}
                  class="p-1.5 text-text-2 border border-border rounded hover:bg-surface-3 transition-colors"
                  title={_("svc.random_path")}
                >
                  <Dice5 size={12} />
                </button>
              {/if}
              {#if key === "ss_password"}
                <button
                  onclick={() => (store.editValue = randomPassword())}
                  class="p-1.5 text-text-2 border border-border rounded hover:bg-surface-3 transition-colors"
                  title={_("svc.random_password")}
                >
                  <Dice5 size={12} />
                </button>
              {/if}
            {/if}
            <button
              onclick={() => store.save(key, store.editValue)}
              class="px-2 py-1 bg-accent text-white text-xs rounded hover:bg-accent-dim transition-colors"
              >{_("action.save")}</button
            >
            <button
              onclick={() => (store.editingField = "")}
              class="px-2 py-1 text-text-2 text-xs border border-border rounded hover:bg-surface-3 transition-colors"
              >{_("action.cancel")}</button
            >
          </div>
        {:else}
          <div class="flex items-center gap-2 min-w-0">
            <div class="text-xs text-text-2 truncate">
              {store.setting(key).is_set ? store.setting(key).value : fallback}
              {#if !store.setting(key).is_set}<span class="opacity-50"
                  >{_("misc.default")}</span
                >{/if}
            </div>
            {#if key === "ss_password" && store.setting(key).is_set}
              <button
                onclick={() => {
                  navigator.clipboard.writeText(store.setting(key).value);
                  store.notify(_("notify.copied"));
                }}
                class="p-1 px-1.5 text-[10px] bg-surface-3 border border-border rounded hover:border-text-2/50 transition-colors shrink-0"
              >
                {_("action.copy")}
              </button>
            {/if}
          </div>
        {/if}
      </div>
      {#if store.editingField !== key && !store.isProtected(key)}
        <div class="flex gap-1 shrink-0 items-center">
          {#if store.setting(key).is_set}<span
              class="w-1.5 h-1.5 rounded-full bg-warning"
            ></span>{/if}
          <button
            onclick={() =>
              store.startEdit(
                key,
                store.setting(key).is_set ? store.setting(key).value : fallback,
              )}
            class="p-1.5 text-text-2 border border-border rounded hover:bg-surface-3 transition-colors"
          >
            <Pencil size={12} />
          </button>
          {#if store.setting(key).is_set}
            <button
              onclick={() => store.reset(key)}
              class="p-1.5 text-danger border border-danger/30 rounded hover:bg-danger/10 transition-colors"
            >
              <RotateCcw size={12} />
            </button>
          {/if}
        </div>
      {/if}
    </div>
  {/snippet}

  <div class="space-y-2">
    {@render toggleRow(
      _("svc.websocket_bridge"),
      "/admin/services/websocket_bridge",
      store.settings.websocket_bridge_enabled ?? "disabled",
      "enabled",
    )}
    <p class="text-xs text-text-2">{_("svc.websocket_bridge_hint")}</p>
  </div>

  <!-- Toggle Services -->
  <div class="space-y-2">
    {@render toggleRow(
      _("svc.registration"),
      "/admin/registration",
      store.settings.registration,
      "open",
    )}
    {@render toggleRow(
      _("svc.jit_registration"),
      "/admin/registration/jit",
      store.settings.jit_registration,
      "enabled",
    )}
    {@render toggleRow(
      _("svc.turn"),
      "/admin/services/turn",
      store.settings.turn_enabled,
      "enabled",
    )}
    {@render toggleRow(
      _("svc.iroh"),
      "/admin/services/iroh",
      store.settings.iroh_enabled,
      "enabled",
    )}
    <div class="ui-card ui-card--rounded ui-card-row items-start gap-3">
      <div class="min-w-0 flex-1">
        <div class="text-sm font-medium">{_("svc.push")}</div>
        <div class="text-xs text-text-2 font-mono">/admin/services/push</div>
        <p class="text-[10px] text-text-2 leading-snug mt-1">
          {store.pushRuntimeEnabled()
            ? _("push.on_hint")
            : _("push.off_hint")}
        </p>
        <p class="text-[10px] text-text-2/80 font-mono break-all mt-0.5">
          {store.settings?.push_notify_url ?? _("push.notify_target")}
        </p>
        {#if store.settings.push_notify_url !== undefined}
          {#if editingProxy}
            <form class="mt-3 space-y-2 text-xs" onsubmit={saveProxy}>
              <label class="block">
                {_("push.configure")}
                <input type="url" dir="ltr" bind:value={proxyUrl} maxlength="2048"
                  placeholder="https://notifications.delta.chat/notify"
                  class="mt-1 w-full rounded border border-border bg-transparent px-2 py-2 text-xs" />
              </label>
              <p class="text-text-2">{_("push.proxy_help")}</p>
              <div class="flex gap-2">
                <button disabled={isWorking} class="rounded bg-accent px-3 py-2 text-white">{_("action.save")}</button>
                <button type="button" disabled={isWorking} onclick={() => editingProxy = false}>{_("action.cancel")}</button>
              </div>
            </form>
          {:else}
            <button type="button" class="mt-2 rounded border border-border px-3 py-2 text-xs disabled:opacity-50"
              disabled={isWorking || store.isProtected("push_mode") || store.isProtected("push_enabled")}
              onclick={() => { proxyUrl = store.settings?.push_notify_url ?? ""; editingProxy = true; }}>
              {_("push.configure")}
            </button>
          {/if}
        {/if}
      </div>
      <ToggleSwitch
        checked={store.pushRuntimeEnabled()}
        disabled={isWorking || store.isProtected("push_mode") || store.isProtected("push_enabled")}
        label={_("svc.push")}
        onclick={() => store.togglePush()}
      />
    </div>
    {@render toggleRow(
      _("svc.admin_web"),
      "/admin/services/admin_web",
      store.settings.admin_web_enabled,
      "enabled",
    )}
    {@render toggleRow(
      _("svc.auto_purge_seen"),
      "/admin/services/auto_purge_seen",
      store.settings.auto_purge_seen_enabled,
      "enabled",
    )}
    {@render toggleRow(
      _("svc.webimap"),
      "/admin/services/webimap",
      store.settings.webimap_enabled,
      "enabled",
    )}
    {@render toggleRow(
      _("svc.websmtp"),
      "/admin/services/websmtp",
      store.settings.websmtp_enabled,
      "enabled",
    )}
    {@render sharedPortRow("imap", store.settings.shared_port_imap === true)}
    {@render sharedPortRow("smtp", store.settings.shared_port_smtp === true)}
    <div class="ui-card ui-card--rounded ui-card-row items-start gap-3">
      <div class="min-w-0 flex-1">
        <div class="text-sm font-medium">{_("svc.webmail_dev")}</div>
        <div class="text-xs text-text-2 font-mono">/admin/services/webmail_dev</div>
        <p class="text-[10px] text-text-2 leading-snug mt-1">
          {store.webmailBrowserAccessEnabled()
            ? _("svc.webmail_dev_on_hint")
            : _("svc.webmail_dev_off_hint")}
        </p>
        {#if !store.webmailBrowserAccessEnabled()}
          <label class="block mt-2 text-xs text-text-2">
            {_("svc.webmail_dev_origin_optional")}
            <input
              type="text"
              bind:value={webmailDevOrigin}
              disabled={isWorking || ["webimap_enabled", "websmtp_enabled", "webmail_cors_origins"].some(key => store.isProtected(key))}
              class="mt-1 w-full px-2 py-1 bg-surface border border-border rounded text-xs text-text outline-none focus:border-accent font-mono"
              placeholder="http://127.0.0.1:5173"
            />
          </label>
        {/if}
      </div>
      <ToggleSwitch
        checked={store.webmailBrowserAccessEnabled()}
        disabled={isWorking || ["webimap_enabled", "websmtp_enabled", "webmail_cors_origins"].some(key => store.isProtected(key))}
        label={_("svc.webmail_dev")}
        onclick={() => store.toggleWebmailBrowserAccess(webmailDevOrigin)}
      />
    </div>
  </div>

  <!-- Configuration -->
  <h3 class="text-sm font-medium mt-6 mb-3 text-text-2">
    {_("svc.configuration")}
  </h3>
  <div class="space-y-2">
    {@render editableRow(
      "webmail_cors_origins",
      _("svc.webmail_cors_origins"),
      "",
      "text",
    )}
    <p class="text-[10px] text-text-2 leading-snug -mt-1 mb-1 px-1">
      {_("svc.webmail_cors_origins_hint")}
    </p>
    {@render editableRow("smtp_hostname", _("svc.smtp_hostname"), "", "text")}
    {@render editableRow("turn_realm", _("svc.turn_realm"), "", "text")}
    {@render editableRow("turn_secret", _("svc.turn_secret"), "", "text")}
    {@render editableRow("turn_relay_ip", _("svc.turn_relay_ip"), "", "text")}
    {@render editableRow("turn_relay_port_min", _("svc.turn_relay_port_min"), "49152", "number")}
    {@render editableRow("turn_relay_port_max", _("svc.turn_relay_port_max"), "65535", "number")}
    <p class="text-[10px] text-text-2 leading-snug -mt-1 mb-1 px-1">
      {_("svc.turn_relay_ports_hint")}
    </p>
    {@render editableRow("turn_ttl", _("svc.turn_ttl"), "", "number")}
    {@render editableRow("iroh_relay_url", _("svc.iroh_relay_url"), "", "text")}
    {@render selectRow(
      "dclogin_imap_security",
      _("svc.dclogin_imap_security"),
      "ssl",
      [
        { value: "ssl", label: _("svc.dclogin_mode_ssl") },
        { value: "starttls", label: _("svc.dclogin_mode_starttls") },
        { value: "default", label: _("svc.dclogin_mode_default") },
      ]
    )}
    {@render selectRow(
      "dclogin_smtp_security",
      _("svc.dclogin_smtp_security"),
      "ssl",
      [
        { value: "ssl", label: _("svc.dclogin_mode_ssl") },
        { value: "starttls", label: _("svc.dclogin_mode_starttls") },
        { value: "default", label: _("svc.dclogin_mode_default") },
      ]
    )}
    {@render editableRow(
      "admin_path",
      _("svc.admin_path"),
      "/api/admin",
      "text",
    )}
    {@render editableRow(
      "admin_web_path",
      _("svc.admin_web_path"),
      "/admin",
      "text",
    )}
    {@render selectRow(
      "language", 
      _("svc.frontpage_language"), 
      "en", 
      [
        { value: "en", label: "English" },
        { value: "fa", label: "فارسی" },
        { value: "es", label: "Español" },
        { value: "ru", label: "Русский" },
      ]
    )}
  </div>
{:else}
  <PageLoader />
{/if}

{#snippet selectRow(key: string, label: string, fallback: string, options: {value: string, label: string}[])}
  <div class="ui-card ui-card--rounded ui-card-row gap-3">
    <div class="min-w-0 flex-1">
      <div class="text-sm font-medium">{label}</div>
      {#if store.isProtected(key)}
          <p class="text-xs text-warning">Read-only: {store.configurationSource(key)?.source}. Change that source and restart the service.</p>
        {/if}
        {#if store.editingField === key && !store.isProtected(key)}
        <div class="flex gap-2 mt-1.5">
          <Select bind:value={store.editValue} class="flex-1 rounded">
            {#each options as opt}
              <option value={opt.value}>{opt.label}</option>
            {/each}
          </Select>
          <button
            onclick={() => store.save(key, store.editValue)}
            class="px-2 py-1 bg-accent text-white text-xs rounded hover:bg-accent-dim transition-colors"
          >
            {_("action.save")}
          </button>
          <button
            onclick={() => (store.editingField = "")}
            class="px-2 py-1 text-text-2 text-xs border border-border rounded hover:bg-surface-3 transition-colors"
          >
            {_("action.cancel")}
          </button>
        </div>
      {:else}
        <div class="text-xs text-text-2">
          {options.find(o => o.value === (store.setting(key).is_set ? store.setting(key).value : fallback))?.label ?? fallback}
          {#if !store.setting(key).is_set}
            <span class="opacity-50">{_("misc.default")}</span>
          {/if}
        </div>
      {/if}
    </div>
    {#if store.editingField !== key && !store.isProtected(key)}
      <div class="flex gap-1 shrink-0 items-center">
        {#if store.setting(key).is_set}
          <span class="w-1.5 h-1.5 rounded-full bg-warning"></span>
        {/if}
        <button
          onclick={() => store.startEdit(key, store.setting(key).is_set ? store.setting(key).value : fallback)}
          class="p-1.5 text-text-2 border border-border rounded hover:bg-surface-3 transition-colors"
        >
          <Pencil size={12} />
        </button>
        {#if store.setting(key).is_set}
          <button
            onclick={() => store.reset(key)}
            class="p-1.5 text-danger border border-danger/30 rounded hover:bg-danger/10 transition-colors"
          >
            <RotateCcw size={12} />
          </button>
        {/if}
      </div>
    {/if}
  </div>
{/snippet}
