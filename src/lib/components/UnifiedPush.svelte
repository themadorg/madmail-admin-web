<script lang="ts">
  import { onDestroy } from 'svelte';
  import { apiCall, type ApiConfig } from '$lib/api';
  import { store } from '$lib/state.svelte';
  import { t } from '$lib/i18n';
  import { subscriptionRequest, type DirectPushSettings } from '$lib/unifiedPush';
  import ToggleSwitch from './ToggleSwitch.svelte';

  const resource = '/admin/services/unified_push';
  const input = 'mt-1 w-full min-w-0 px-3 py-2 bg-surface border border-border rounded text-sm';
  const button = 'rounded border border-border px-3 py-2 text-xs disabled:opacity-50';
  let settings = $state<DirectPushSettings | null>(null);
  let busy = $state(false);
  let origin = $state('');
  let contact = $state('');
  let mailbox = $state('');
  let subscription = $state('');
  let error = $state('');
  let revision = 0;
  onDestroy(() => { revision++; subscription = ''; });

  $effect(() => {
    const config = store.cfg();
    const current = ++revision;
    settings = null;
    subscription = mailbox = error = '';
    busy = false;
    if (store.connected) void load(config, current);
  });

  async function load(config: ApiConfig, current: number) {
    const result = await apiCall<DirectPushSettings>(config, resource);
    if (current !== revision || !result.data) return;
    settings = result.data;
    origin = settings.origin;
    contact = settings.contact;
  }

  async function change(body: { action: string; [key: string]: unknown }) {
    if (busy) return;
    const current = revision;
    busy = true;
    error = '';
    const result = await apiCall<DirectPushSettings>(store.cfg(), resource, 'POST', body);
    if (current !== revision) return;
    busy = false;
    if (result.error || !result.data) { error = result.error || t('up.invalid'); return; }
    if (body.action === 'test') { store.notify(t('up.accepted')); return; }
    settings = result.data;
    if (body.action === 'configure') {
      origin = settings.origin;
      contact = settings.contact;
    }
    if (body.action === 'add') subscription = mailbox = '';
    store.notify(t('up.saved'));
  }

  function add(event: SubmitEvent) {
    event.preventDefault();
    try { void change(subscriptionRequest(mailbox, subscription)); }
    catch { error = t('up.invalid'); }
  }
</script>

{#if settings}
  <section class="ui-card ui-card--rounded space-y-3 p-4 text-sm">
    <div class="flex items-center justify-between gap-3">
      <h2 class="font-medium">UnifiedPush</h2>
      <ToggleSwitch label="UnifiedPush" checked={settings.enabled} disabled={busy || !settings.public_key}
        onclick={() => change({action: settings?.enabled ? 'disable' : 'enable'})} />
    </div>
    <p class="text-xs text-text-2">{t('up.help')}
      <a class="underline" href="https://madmail.chat/docs/guide/unified-push" target="_blank" rel="noreferrer">{t('up.guide')}</a>
    </p>
    <form class="space-y-2" onsubmit={(e) => { e.preventDefault(); void change({action:'configure', origin:origin.trim(), contact:contact.trim()}); }}>
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="min-w-0 text-xs">{t('up.origin')}
          <input class={input} dir="ltr" type="url" required placeholder="https://push.example.org" bind:value={origin} />
        </label>
        <label class="min-w-0 text-xs">{t('up.contact')}
          <input class={input} dir="ltr" type="email" required placeholder="ops@example.org" bind:value={contact} />
        </label>
      </div>
      <button class={button} disabled={busy}>{t('action.save')}</button>
    </form>
    {#if settings.public_key}
      <label class="block text-xs">{t('up.key')}
        <input class={input + ' font-mono'} dir="ltr" readonly value={settings.public_key} onclick={(e) => e.currentTarget.select()} />
      </label>
      <form class="space-y-2" onsubmit={add}>
        <label class="block text-xs">{t('up.mailbox')}
          <input class={input} dir="ltr" required placeholder="alice@example.org" bind:value={mailbox} />
        </label>
        <label class="block text-xs">{t('up.json')}
          <textarea class={input + ' font-mono'} rows="3" dir="ltr" autocomplete="off" spellcheck="false" required bind:value={subscription}></textarea>
        </label>
        <button class={button} disabled={busy}>{t('up.add')}</button>
      </form>
      {#each settings.mailboxes as address (address)}
        <div class="flex flex-wrap items-center gap-2 border-t border-border pt-2">
          <span dir="ltr" class="min-w-0 flex-1 break-all text-xs">{address}</span>
          <button class={button} disabled={busy} onclick={() => change({action:'test',mailbox:address})}>{t('up.test')}</button>
          <button class={button} disabled={busy} onclick={() => change({action:'remove',mailbox:address})}>{t('up.remove')}</button>
        </div>
      {/each}
    {/if}
    {#if error}<p role="alert" class="text-xs text-danger">{error}</p>{/if}
  </section>
{/if}
