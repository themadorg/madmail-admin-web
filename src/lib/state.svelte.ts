import { configurationSource, protectionMessage } from '$lib/configurationPolicy';
// Shared reactive state for the admin dashboard.
// Uses a singleton object with $state fields so it can be exported from a module.

import {
    api,
    fetchOverview,
    isEmbeddedAdminShell,
    isViteDevShell,
    devProxyEnabled,
    isLoopbackMadmailApiUrl,
    viteDevAdminApiUrl,
    type ApiConfig,
    type StatusResponse,
    type OverviewResponse,
    type StorageResponse,
    type AllSettings,
    type AccountList,
    type QuotaStats,
    type BandwidthMonth,
    type BandwidthResponse,
    type BandwidthUsersResponse,
    type SettingValue,
    type BlocklistResponse,
    type DnsListResponse,
    type DkimResponse,
    type DkimCheckResponse,
    type ExchangerListResponse,
    type RegistrationTokenListResponse,
    type CreateAccountResponse,
    type FederationSettingsResponse,
    type FederationRulesResponse,
    type FederationServersResponse,
    type FederationSizeResponse,
} from '$lib/api';
import { serverCapabilities } from '$lib/stores/serverCapabilities.svelte';
import { t } from '$lib/i18n';
import { compareVersions } from '$lib/version';
import {
    applySettingsToAdminBaseUrl,
    isUnderAdminWebPath,
    normalizeAdminApiUrl,
    normalizeAdminWebPath,
} from '$lib/adminUrl';
import { adminConnectionKey, planAdminPathFollowUp } from '$lib/adminPathApply';
import { saveServer } from '$lib/servers';
import { migrateServerKey } from '$lib/userTags';
import {
    getPageRefreshLoaders,
    normalizeRoutePath,
} from '$lib/pageRefresh';

/** Map admin toggle API paths to settings snapshot fields */
const TOGGLE_RESOURCE_SETTINGS: Record<string, keyof AllSettings> = {
    '/admin/registration': 'registration',
    '/admin/registration/jit': 'jit_registration',
    '/admin/services/turn': 'turn_enabled',
    '/admin/services/iroh': 'iroh_enabled',
    '/admin/services/push': 'push_enabled',
    '/admin/services/admin_web': 'admin_web_enabled',
    '/admin/services/auto_purge_seen': 'auto_purge_seen_enabled',
    '/admin/services/message_retention': 'message_retention_enabled',
    '/admin/services/webimap': 'webimap_enabled',
    '/admin/services/websmtp': 'websmtp_enabled',
    '/admin/services/websocket_bridge': 'websocket_bridge_enabled',
    '/admin/services/shadowsocks': 'ss_enabled',
    '/admin/services/ss_ws': 'ss_ws_enabled',
    '/admin/services/ss_grpc': 'ss_grpc_enabled',
    '/admin/services/http_proxy': 'http_proxy_enabled',
};

/** Toggles that need a service reload before they take effect (Apply & Restart in header). */
const RESTART_DEFERRAL_RESOURCES = new Set([
    '/admin/services/shadowsocks',
    '/admin/services/ss_ws',
    '/admin/services/ss_grpc',
    '/admin/services/http_proxy',
    '/admin/services/turn',
    '/admin/services/iroh',
    '/admin/services/push',
    '/admin/services/admin_web',
]);

/** Map admin toggle API paths to i18n keys for toast labels */
const TOGGLE_RESOURCE_I18N: Record<string, string> = {
    '/admin/registration': 'svc.registration',
    '/admin/registration/jit': 'svc.jit_registration',
    '/admin/services/turn': 'svc.turn',
    '/admin/services/iroh': 'svc.iroh',
    '/admin/services/admin_web': 'svc.admin_web',
    '/admin/services/auto_purge_seen': 'svc.auto_purge_seen',
    '/admin/services/message_retention': 'svc.message_retention',
    '/admin/services/webimap': 'svc.webimap',
    '/admin/services/websmtp': 'svc.websmtp',
    '/admin/services/websocket_bridge': 'svc.websocket_bridge',
    '/admin/services/shadowsocks': 'svc.shadowsocks',
    '/admin/services/ss_ws': 'proxy.ws',
    '/admin/services/ss_grpc': 'proxy.grpc',
    '/admin/services/http_proxy': 'proxy.http_proxy',
};

function toggleResourceLabel(resource: string): string {
    const key = TOGGLE_RESOURCE_I18N[resource];
    return key ? t(key) : (resource.split('/').pop() ?? resource);
}

function applyToggleToSettings(settings: AllSettings, resource: string, status: string) {
    const key = TOGGLE_RESOURCE_SETTINGS[resource];
    if (!key) return;
    (settings as unknown as Record<string, string | SettingValue>)[key] = status;
}

function toggleStatusLabel(status: string | undefined): string {
    if (!status) return '';
    if (status === 'enabled' || status === 'disabled') {
        return t(status === 'enabled' ? 'proxy.enabled' : 'proxy.disabled');
    }
    if (status === 'open' || status === 'closed') {
        return t(status === 'open' ? 'svc.toggle_open' : 'svc.toggle_closed');
    }
    return status;
}

const PURGE_CONFIRM_KEYS: Record<string, string> = {
    purge_read: 'queue.confirm_queue_purge_read',
    purge_all: 'queue.confirm_queue_purge_all',
    purge_read_blobs: 'queue.confirm_queue_purge_blobs',
};

const PURGE_NOTIFY_KEYS: Record<string, string> = {
    purge_read: 'queue.purge_notify_read',
    purge_all: 'queue.purge_notify_all',
    purge_read_blobs: 'queue.purge_notify_blobs',
};

// --- Initialization ---
let savedUrl = '';
let savedToken = '';
if (typeof localStorage !== 'undefined') {
    savedUrl = localStorage.getItem('madmail_url') ?? '';
    savedToken = localStorage.getItem('madmail_token') ?? '';
    if (savedUrl) {
        savedUrl = normalizeAdminApiUrl(savedUrl);
    }
    if (devProxyEnabled()) {
        const proxyUrl = viteDevAdminApiUrl();
        if (!savedUrl || isLoopbackMadmailApiUrl(savedUrl)) {
            savedUrl = proxyUrl;
        }
    }
    try {
        if (savedUrl && !new URL(savedUrl).pathname.replace(/\/+$/, '')) {
            savedUrl = savedUrl.replace(/\/+$/, '') + '/api/admin';
            localStorage.setItem('madmail_url', savedUrl);
        }
    } catch { /* invalid URL */ }
}

// --- Singleton reactive store ---
class AdminState {
    // Connection
    baseUrl = $state(savedUrl);
    token = $state(savedToken);
    connected = $state(false);
    connectError = $state('');
    connecting = $state(false);
    serverVersion = $state('');
    latestServerVersion = $state('');
    checkingUpdates = $state(false);

    // Data
    overview = $state<OverviewResponse | null>(null);
    overviewLoading = $state(false);
    status = $state<StatusResponse | null>(null);
    storage = $state<StorageResponse | null>(null);
    settings = $state<AllSettings | null>(null);
    settingsLoading = $state(false);
    accounts = $state<AccountList | null>(null);
    accountsSectionLoading = $state(false);
    quota = $state<QuotaStats | null>(null);
    blocklist = $state<BlocklistResponse | null>(null);
    /** Null until the connected server has answered. */
    bandwidthSupported = $state<boolean | null>(null);
    bandwidth = $state<BandwidthResponse | null>(null);
    bandwidthLoading = $state(false);
    /** Days to request, and the days `bandwidth` covers. */
    bandwidthDays = $state(30);
    bandwidthLoadedDays = $state(30);
    bandwidthUsers = $state<BandwidthUsersResponse | null>(null);
    bandwidthUsersLoading = $state(false);
    bandwidthMonth = $state<BandwidthMonth>('current');
    bandwidthUsersLimit = $state(50);
    /** Exact account to show, or empty for the top accounts. */
    bandwidthUsername = $state('');
    /** Latest request of each kind. Older answers are dropped. */
    private bandwidthRequest = 0;
    private bandwidthUsersRequest = 0;
    endpointOverrides = $state<DnsListResponse | null>(null);
    endpointOverridesLoading = $state(false);
    dkim = $state<DkimResponse | null>(null);
    dkimLoading = $state(false);
    dkimChecked = $state(false);
    dkimCheckResult = $state<DkimCheckResponse | null>(null);
    dkimChecking = $state(false);
    exchangers = $state<ExchangerListResponse | null>(null);
    exchangersLoading = $state(false);
    registrationTokens = $state<RegistrationTokenListResponse | null>(null);
    federationSettings = $state<FederationSettingsResponse | null>(null);
    federationSize = $state<FederationSizeResponse | null>(null);
    federationRules = $state<FederationRulesResponse | null>(null);
    federationServers = $state<FederationServersResponse | null>(null);
    federationSectionLoading = $state(false);
    editingFederationSize = $state(false);
    federationSizeEditValue = $state('');

    // UI
    toast = $state('');
    toastType = $state<'ok' | 'err'>('ok');
    pendingRestart = $state(false);
    /** Admin API URL to probe after a path change that was not confirmed. */
    pendingAdminUrl = $state('');
    reloading = $state(false);
    /** Bumped when the signed-in server changes so old reconnect polls stop. */
    private connectionEpoch = 0;
    /** Origin and token that own `pendingAdminUrl`. */
    private pendingConnectionKey = '';
    private sessionKey = '';
    /** Identifies the save/reset that currently owns `busy`. */
    private operationId = 0;
    /** Connection epoch of the operation that owns `busy`. */
    private operationEpoch = 0;
    editingField = $state('');
    editValue = $state('');
    refreshing = $state(false);
    busy = $state(false);
    confirmingDelete = $state('');
    newAccount = $state<CreateAccountResponse | null>(null);

    // Derived
    get shadowsocksUrl(): string {
        if (!this.settings || this.settings.ss_enabled !== 'enabled') return '';
        if (this.settings.shadowsocks_url) return this.settings.shadowsocks_url;

        const getVal = (key: string, fallback: string) => {
            if (this.editingField === key) return this.editValue;
            return this.setting(key).value || fallback;
        };

        const cipher = getVal('ss_cipher', 'chacha20-ietf-poly1305');
        const password = getVal('ss_password', '');
        const port = getVal('ss_port', '8388');

        if (!password) return '';

        try {
            const url = new URL(this.baseUrl);
            const userinfo = `${cipher}:${password}`;
            const auth = btoa(userinfo).replace(/=+$/, '');
            const tag = encodeURIComponent(url.hostname);
            // Plain SS URL (raw TCP) — compatible with Delta Chat.
            // gRPC transport is available on port+1 for v2ray-plugin clients.
            return `ss://${auth}@${url.hostname}:${port}#${tag}`;
        } catch {
            return '';
        }
    }

    // --- Helpers ---
    cfg(): ApiConfig {
        return { baseUrl: this.baseUrl, token: this.token };
    }

    /**
     * Confirmed remounts become the live URL. Otherwise the panel stays on the
     * current URL and remembers the saved path for the next reconnect.
     * Returns true when the live URL changed.
     */
    private commitAdminPath(
        savedPath: string,
        data: SettingValue | undefined,
        origin: ApiConfig,
    ): { confirmed: boolean; destination: string } {
        const plan = planAdminPathFollowUp(origin.baseUrl, savedPath, data);
        if (!plan.confirmed) {
            this.pendingAdminUrl = plan.pendingUrl ?? '';
            this.pendingConnectionKey = adminConnectionKey(origin.baseUrl, origin.token);
            this.pendingRestart = true;
            this.notify(t('notify.restart_pending'), 'err');
            return { confirmed: false, destination: plan.destination };
        }
        this.pendingAdminUrl = '';
        this.pendingConnectionKey = '';
        this.baseUrl = plan.destination;
        localStorage.setItem('madmail_url', this.baseUrl);
        this.pendingRestart = false;
        return { confirmed: true, destination: plan.destination };
    }

    /** A save/reset may start when the panel is idle or the in-flight one belongs to a retired server. */
    private canStartOperation(): boolean {
        return !this.busy || this.operationEpoch !== this.connectionEpoch;
    }

    private beginOperation(): number {
        this.operationId += 1;
        this.operationEpoch = this.connectionEpoch;
        this.busy = true;
        return this.operationId;
    }

    private finishOperation(id: number) {
        if (this.operationId === id) this.busy = false;
    }

    /** Forget a deferred path and stop reconnect polls from the previous server. */
    private retireConnection() {
        this.connectionEpoch += 1;
        this.pendingAdminUrl = '';
        this.pendingConnectionKey = '';
        this.pendingRestart = false;
    }

    /** A different origin or token is a different connection. */
    private adoptConnection(baseUrl: string, token: string) {
        const key = adminConnectionKey(baseUrl, token);
        if (key === this.sessionKey) return;
        this.retireConnection();
        this.sessionKey = key;
    }

    private pendingProbe(): ApiConfig | null {
        if (!this.pendingAdminUrl) return null;
        if (this.pendingConnectionKey !== adminConnectionKey(this.baseUrl, this.token)) return null;
        return { baseUrl: this.pendingAdminUrl, token: this.token };
    }

    /**
     * Poll `probe` until it answers. `epoch` is the connection that started the
     * poll. A later disconnect or server switch drops the result, and a success
     * commits `probe.baseUrl` rather than whatever pending URL is current.
     */
    private watchAdminPath(epoch: number, probe: ApiConfig, adoptProbedUrl: boolean) {
        setTimeout(async () => {
            for (let i = 0; i < 10; i++) {
                await new Promise((r) => setTimeout(r, 2000));
                if (epoch !== this.connectionEpoch) return;
                const status = await api.status(probe);
                if (epoch !== this.connectionEpoch) return;
                if (status.data) {
                    if (adoptProbedUrl) {
                        this.baseUrl = probe.baseUrl;
                        localStorage.setItem('madmail_url', this.baseUrl);
                        if (this.pendingAdminUrl === probe.baseUrl) {
                            this.pendingAdminUrl = '';
                            this.pendingConnectionKey = '';
                        }
                        if (!this.pendingAdminUrl) this.pendingRestart = false;
                    }
                    this.notify(t('notify.online'));
                    await this.refresh();
                    return;
                }
            }
            if (epoch !== this.connectionEpoch) return;
            this.notify(t('notify.restart_pending'), 'err');
        }, 1000);
    }

    notify(msg: string, type: 'ok' | 'err' = 'ok') {
        this.toast = msg;
        this.toastType = type;
        setTimeout(() => { this.toast = ''; }, 3000);
    }

    setting(key: string): SettingValue {
        if (!this.settings) return { key, value: '', is_set: false };
        return (this.settings as Record<string, any>)[key] ?? { key, value: '', is_set: false };
    }

    fmtBytes(b: number): string {
        if (!b || isNaN(b)) return '0 B';
        if (b < 1024) return `${b} B`;
        if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
        if (b < 1073741824) return `${(b / 1048576).toFixed(1)} MB`;
        return `${(b / 1073741824).toFixed(1)} GB`;
    }

    /**
     * Compares two semantic versions.
     * Returns 1 if v1 > v2, -1 if v1 < v2, 0 if equal.
     */
    get hasUpdate(): boolean {
        if (!this.latestServerVersion) return false;
        const current = this.status?.version ?? this.serverVersion;
        if (!current) return false;
        return compareVersions(current, this.latestServerVersion) < 0;
    }

    // --- API actions ---
    /**
     * If the DB override for admin_web_path does not match the current browser path,
     * navigate to the configured path (e.g. after a CLI change) so the SPA keeps working.
     */
    /**
     * Keep the stored admin API path aligned with `admin_path`.
     * Host and port stay on the URL that reached this server. Pass
     * `{ followListener: true }` after the operator changes the listen port
     * in this session so the UI reconnects on that listener.
     */
    syncConnectionBaseUrlWithSettings(options?: { followListener?: boolean }) {
        if (!this.connected || !this.settings || !this.baseUrl) {
            return;
        }
        const next = applySettingsToAdminBaseUrl(this.baseUrl, this.settings, options);
        if (next === this.baseUrl) {
            return;
        }
        // Same server, new URL (port or SMTP hostname). Keep local tags with it.
        migrateServerKey(this.baseUrl, next);
        this.baseUrl = next;
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem('madmail_url', next);
        }
        saveServer(next, this.token).catch(() => { });
    }

    syncAdminWebPathFromSettings() {
        if (typeof window === 'undefined' || !this.settings) {
            return;
        }
        // Only when madmail serves this SPA on the same host as the admin API.
        // Hosted panels (e.g. admin.madmail.chat → remote 1.1.1.1) must not redirect.
        if (isViteDevShell() || !isEmbeddedAdminShell(this.baseUrl)) {
            return;
        }
        const s = this.settings.admin_web_path;
        if (!s.is_set || !s.value?.trim()) {
            return;
        }
        const want = normalizeAdminWebPath(s.value);
        if (isUnderAdminWebPath(window.location.pathname, want)) {
            return;
        }
        const u = new URL(`${want}/`, window.location.origin);
        u.search = window.location.search;
        u.hash = window.location.hash;
        window.location.replace(u.toString());
    }

    async connect() {
        if (!this.baseUrl || !this.token || this.connecting) return;
        // Normalize first: adoptConnection keys the session on the final URL.
        this.baseUrl = normalizeAdminApiUrl(this.baseUrl);
        this.adoptConnection(this.baseUrl, this.token);
        this.connecting = true;
        this.connectError = '';
        const res = await fetchOverview(this.cfg());
        this.connecting = false;
        if (res.error) { this.connectError = res.error; return; }
        localStorage.setItem('madmail_url', this.baseUrl);
        localStorage.setItem('madmail_token', this.token);
        saveServer(this.baseUrl, this.token).catch(() => { });
        this.applyOverviewResponse(res);
        this.connected = true;
    }

    /** Apply `GET /admin/overview` (or legacy composed) payload into store fields. */
    applyOverviewResponse(res: { data?: OverviewResponse; version?: string }) {
        if (res.data) {
            this.overview = res.data;
            this.status = {
                version: res.data.version,
                users: res.data.users,
                uptime: res.data.uptime,
                sent_messages: res.data.sent_messages,
                outbound_messages: res.data.outbound_messages,
                received_messages: res.data.received_messages,
                imap: res.data.imap,
                turn: res.data.turn,
                shadowsocks: res.data.shadowsocks,
                email_servers: res.data.email_servers,
                federation_traffic: res.data.federation_traffic,
                message_retention: res.data.message_retention,
            };
            this.storage = {
                disk: res.data.disk,
                state_dir: this.storage?.state_dir ?? { path: '', size_bytes: 0 },
            };
            if (res.data.settings) {
                this.settings = res.data.settings;
                this.syncConnectionBaseUrlWithSettings();
                this.syncAdminWebPathFromSettings();
            }
        }
        if (res.version) this.serverVersion = res.version;
    }

    async loadOverview(opts?: { force?: boolean }) {
        if (!this.connected || this.overviewLoading) return;
        if (!opts?.force && this.overview) return;
        this.overviewLoading = true;
        try {
            const res = await fetchOverview(this.cfg());
            if (res.error) {
                this.notify(res.error, 'err');
                return;
            }
            this.applyOverviewResponse(res);
        } finally {
            this.overviewLoading = false;
        }
    }

    async loadStorage() {
        if (!this.connected) return;
        const res = await api.storage(this.cfg());
        if (res.error) { this.notify(res.error, 'err'); return; }
        if (res.data) this.storage = res.data;
        if (res.version) this.serverVersion = res.version;
    }

    async loadSettings() {
        if (!this.connected) return;
        this.settingsLoading = true;
        try {
            const res = await api.settings(this.cfg());
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (res.data) {
                this.settings = res.data;
                this.syncConnectionBaseUrlWithSettings();
                this.syncAdminWebPathFromSettings();
            }
            if (res.version) this.serverVersion = res.version;
        } finally {
            this.settingsLoading = false;
        }
    }

    async loadAccounts() {
        if (!this.connected) return;
        const res = await api.accounts(this.cfg());
        if (res.error) { this.notify(res.error, 'err'); return; }
        if (res.data) this.accounts = res.data;
        if (res.version) this.serverVersion = res.version;
    }

    async loadQuota() {
        if (!this.connected) return;
        const res = await api.quota(this.cfg());
        if (res.error) { this.notify(res.error, 'err'); return; }
        if (res.data) this.quota = res.data;
        if (res.version) this.serverVersion = res.version;
    }

    async loadBlocklist() {
        if (!this.connected) return;
        const res = await api.blocklist(this.cfg());
        if (res.error) { this.notify(res.error, 'err'); return; }
        if (res.data) this.blocklist = res.data;
        if (res.version) this.serverVersion = res.version;
    }

    /** `probe`: only find out whether the server has these routes, without reporting errors. */
    async loadBandwidth({ probe = false } = {}) {
        if (!this.connected) return;
        const request = ++this.bandwidthRequest;
        const days = this.bandwidthDays;
        this.bandwidthLoading = true;
        const res = await api.bandwidth(this.cfg(), days);
        if (request !== this.bandwidthRequest) return;
        this.bandwidthLoading = false;
        if (res.error) {
            if (this.isUnknownAdminResource(res)) {
                this.bandwidthSupported = false;
                return;
            }
            // Any other error says nothing about support: show the tab, and let the page retry.
            this.bandwidthSupported ??= true;
            if (!probe) this.notify(res.error, 'err');
            return;
        }
        if (!res.data) return;
        this.bandwidthSupported = true;
        this.bandwidth = res.data;
        this.bandwidthLoadedDays = days;
    }

    async loadBandwidthUsers() {
        if (!this.connected || this.bandwidthSupported === false) return;
        const request = ++this.bandwidthUsersRequest;
        this.bandwidthUsersLoading = true;
        const res = await api.bandwidthUsers(this.cfg(), {
            month: this.bandwidthMonth,
            limit: this.bandwidthUsersLimit,
            username: this.bandwidthUsername || undefined,
        });
        if (request !== this.bandwidthUsersRequest) return;
        this.bandwidthUsersLoading = false;
        if (res.error) {
            // `loadBandwidth` reports servers without these routes.
            if (!this.isUnknownAdminResource(res)) this.notify(res.error, 'err');
            return;
        }
        if (res.data) this.bandwidthUsers = res.data;
    }

    private resetBandwidth() {
        // Drops answers still on their way from the previous server.
        this.bandwidthRequest += 1;
        this.bandwidthUsersRequest += 1;
        this.bandwidthSupported = null;
        this.bandwidth = null;
        this.bandwidthUsers = null;
        this.bandwidthLoading = this.bandwidthUsersLoading = false;
        this.bandwidthUsername = '';
        this.bandwidthMonth = 'current';
        this.bandwidthUsersLimit = 50;
    }

    async loadEndpointOverrides() {
        if (!this.connected) return;
        this.endpointOverridesLoading = true;
        try {
            const res = await api.dns(this.cfg());
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (res.data) this.endpointOverrides = res.data;
            if (res.version) this.serverVersion = res.version;
        } finally {
            this.endpointOverridesLoading = false;
        }
    }

    async loadExchangers() {
        if (!this.connected) return;
        this.exchangersLoading = true;
        try {
            const res = await api.exchangers(this.cfg());
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (res.data) this.exchangers = res.data;
            if (res.version) this.serverVersion = res.version;
        } finally {
            this.exchangersLoading = false;
        }
    }

    async loadDkim() {
        if (!this.connected) return;
        this.dkimLoading = true;
        try {
            const res = await api.dkim(this.cfg());
            if (res.error) {
                if (this.isUnknownAdminResource(res)) {
                    this.dkim = null;
                    return;
                }
                this.notify(res.error, 'err');
                return;
            }
            if (res.data) this.dkim = res.data;
            if (res.version) this.serverVersion = res.version;
        } finally {
            this.dkimChecked = true;
            this.dkimLoading = false;
        }
    }

    async checkDkim() {
        if (!this.connected) return;
        this.dkimChecking = true;
        try {
            const res = await api.dkimCheck(this.cfg());
            if (res.error) {
                this.notify(res.error, 'err');
                return;
            }
            if (res.data) this.dkimCheckResult = res.data;
            if (res.version) this.serverVersion = res.version;
        } finally {
            this.dkimChecking = false;
        }
    }

    async loadRegistrationTokens() {
        if (!this.connected) return;
        const res = await api.registrationTokens(this.cfg());
        if (res.error) { this.notify(res.error, 'err'); return; }
        if (res.data) this.registrationTokens = res.data;
        if (res.version) this.serverVersion = res.version;
    }

    async loadFederationSettings() {
        if (!this.connected) return;
        const res = await api.federationSettings(this.cfg());
        if (res.error) { this.notify(res.error, 'err'); return; }
        if (res.data) this.federationSettings = res.data;
    }

    async loadFederationSize() {
        if (!this.connected) return;
        const res = await api.federationSize(this.cfg());
        if (res.error) {
            if (res.status === 404 || res.error.includes('unknown resource')) {
                this.federationSize = null;
            }
            return;
        }
        if (res.data) this.federationSize = res.data;
    }

    async loadFederationRules() {
        if (!this.connected) return;
        const res = await api.federationRules(this.cfg());
        if (res.error) { this.notify(res.error, 'err'); return; }
        if (res.data) this.federationRules = res.data;
    }

    async loadFederationServers() {
        if (!this.connected) return;
        const res = await api.federationServers(this.cfg());
        if (res.error) { this.notify(res.error, 'err'); return; }
        if (res.data) this.federationServers = res.data;
    }

    /** Load summary data shown in the accounts section header. */
    async loadAccountsSection() {
        if (!this.connected) return;
        this.accountsSectionLoading = true;
        try {
            await Promise.all([
                this.loadAccounts(),
                this.loadBlocklist(),
                this.loadQuota(),
                this.loadRegistrationTokens(),
            ]);
        } finally {
            this.accountsSectionLoading = false;
        }
    }

    /** Load shared federation layout data. */
    async loadFederationSection() {
        if (!this.connected) return;
        this.federationSectionLoading = true;
        try {
            await Promise.all([
                this.loadFederationSettings(),
                this.loadFederationSize(),
                this.loadFederationRules(),
                this.loadFederationServers(),
                this.loadSettings(),
            ]);
        } finally {
            this.federationSectionLoading = false;
        }
    }

    async refresh() {
        if (this.refreshing || !this.connected) return;
        this.refreshing = true;
        try {
            await Promise.all([
                this.loadOverview({ force: true }),
                this.loadSettings(),
                this.loadAccounts(),
                this.loadQuota(),
                this.loadBlocklist(),
                this.loadEndpointOverrides(),
                this.loadExchangers(),
                this.loadRegistrationTokens(),
                this.loadFederationSettings(),
                this.loadFederationSize(),
                this.loadFederationRules(),
                this.loadFederationServers(),
            ]);
        } finally {
            this.refreshing = false;
        }
    }

    /** Header refresh — reload only what the current route needs. */
    async refreshForPath(pathname: string) {
        if (this.refreshing || !this.connected) return;
        const path = normalizeRoutePath(pathname);
        const loaders = getPageRefreshLoaders(this, path);
        this.refreshing = true;
        try {
            await Promise.all(loaders.map((load) => load()));
        } finally {
            this.refreshing = false;
        }
    }

    disconnect() {
        this.retireConnection();
        this.sessionKey = '';
        this.connected = false;
        localStorage.removeItem('madmail_url');
        localStorage.removeItem('madmail_token');
        this.baseUrl = '';
        this.token = '';
        this.status = this.storage = this.settings = this.accounts = this.quota = this.blocklist = this.endpointOverrides = this.exchangers = this.registrationTokens = null;
        this.overview = null;
        this.resetBandwidth();
        this.dkim = null;
        this.dkimChecked = false;
        this.dkimCheckResult = null;
        this.dkimChecking = false;
        this.federationSettings = this.federationSize = this.federationRules = this.federationServers = null;
        this.newAccount = null;
        serverCapabilities.reset();
    }

    private isUnknownAdminResource(res: { error?: string; status: number }): boolean {
        return res.status === 404 || !!res.error?.includes('unknown resource');
    }

    private appendCorsOrigin(existing: string, origin: string): string {
        const list = existing
            .split(/[,\n\r]+/)
            .map((s) => s.trim())
            .filter(Boolean);
        if (!list.includes(origin)) list.push(origin);
        return list.join('\n');
    }

    private applyWebmailDevResult(webimap: string, websmtp: string, corsOrigins?: string) {
        if (!this.settings) return;
        this.settings.webimap_enabled = webimap;
        this.settings.websmtp_enabled = websmtp;
        if (corsOrigins !== undefined && this.settings.webmail_cors_origins) {
            this.settings.webmail_cors_origins = {
                ...this.settings.webmail_cors_origins,
                value: corsOrigins,
                is_set: true,
            };
        }
    }

    private async enableWebmailDevLegacy(origin: string): Promise<void> {
        for (const resource of ['/admin/services/webimap', '/admin/services/websmtp'] as const) {
            const res = await api.setToggle(this.cfg(), resource, 'enable');
            if (res.error) {
                this.notify(res.error, 'err');
                return;
            }
            if (this.settings && res.data?.status) {
                applyToggleToSettings(this.settings, resource, res.data.status);
            }
        }

        const existing = this.settings?.webmail_cors_origins?.is_set
            ? (this.settings.webmail_cors_origins.value ?? '')
            : '';
        const corsValue = this.appendCorsOrigin(existing, origin);
        const corsRes = await api.setSetting(this.cfg(), 'webmail_cors_origins', corsValue);
        if (corsRes.error) {
            if (this.isUnknownAdminResource(corsRes)) {
                this.applyWebmailDevResult('enabled', 'enabled');
                this.notify(t('notify.webmail_dev_partial', { origin }), 'err');
                return;
            }
            this.notify(corsRes.error, 'err');
            return;
        }
        this.applyWebmailDevResult('enabled', 'enabled', corsRes.data?.value ?? corsValue);
        this.notify(t('notify.webmail_dev_enabled', { origin }));
    }

    /** True when WebIMAP + WebSMTP are both on (browser CORS reflect mode). */
    webmailBrowserAccessEnabled(): boolean {
        return (
            this.settings?.webimap_enabled === 'enabled' &&
            this.settings?.websmtp_enabled === 'enabled'
        );
    }

    private async disableWebmailDevLegacy(): Promise<void> {
        for (const resource of ['/admin/services/webimap', '/admin/services/websmtp'] as const) {
            const res = await api.setToggle(this.cfg(), resource, 'disable');
            if (res.error) {
                this.notify(res.error, 'err');
                return;
            }
            if (this.settings && res.data?.status) {
                applyToggleToSettings(this.settings, resource, res.data.status);
            }
        }
        this.applyWebmailDevResult('disabled', 'disabled');
        this.notify(t('notify.webmail_dev_disabled'));
    }

    async disableWebmailDev() {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.disableWebmailDev(this.cfg());
            if (res.error) {
                if (this.isUnknownAdminResource(res)) {
                    await this.disableWebmailDevLegacy();
                    return;
                }
                this.notify(res.error, 'err');
                return;
            }
            if (res.data) {
                this.applyWebmailDevResult(res.data.webimap_enabled, res.data.websmtp_enabled);
            }
            this.notify(t('notify.webmail_dev_disabled'));
        } finally {
            this.busy = false;
        }
    }

    async enableWebmailDev(origin?: string) {
        if (this.busy) return;
        const trimmed = origin?.trim() ?? '';
        this.busy = true;
        try {
            const res = await api.enableWebmailDev(this.cfg(), trimmed || undefined);
            if (res.error) {
                if (this.isUnknownAdminResource(res)) {
                    if (!trimmed) {
                        await this.enableWebmailDevLegacy(
                            typeof location !== 'undefined'
                                ? location.origin
                                : 'http://127.0.0.1:5173',
                        );
                        return;
                    }
                    await this.enableWebmailDevLegacy(trimmed);
                    return;
                }
                this.notify(res.error, 'err');
                return;
            }
            if (this.settings && res.data) {
                this.applyWebmailDevResult(
                    res.data.webimap_enabled,
                    res.data.websmtp_enabled,
                    res.data.cors_origins,
                );
            }
            this.notify(
                trimmed
                    ? t('notify.webmail_dev_enabled', { origin: trimmed })
                    : t('notify.webmail_dev_enabled_generic'),
            );
        } finally {
            this.busy = false;
        }
    }

    async toggleWebmailBrowserAccess(origin?: string) {
        if (this.preventProtected("webimap_enabled", "websmtp_enabled", "webmail_cors_origins")) return;
        if (this.webmailBrowserAccessEnabled()) {
            await this.disableWebmailDev();
        } else {
            await this.enableWebmailDev(origin);
        }
    }

    configurationSource(key: string) {
        return configurationSource(this.settings?.configuration_sources, key);
    }
    isProtected(key: string): boolean { return this.configurationSource(key)?.locked ?? false; }
    protectedResource(resource: string): string {
        return String(TOGGLE_RESOURCE_SETTINGS[resource] ?? resource.split('/').pop() ?? '');
    }
    private preventProtected(...keys: string[]): boolean {
        for (const key of keys) {
            const message = protectionMessage(this.settings?.configuration_sources, key);
            if (message) { this.notify(message, 'err'); return true; }
        }
        return false;
    }

    async toggleService(resource: string, current: string) {
        if (this.preventProtected(this.protectedResource(resource))) return;
        if (resource === '/admin/services/push') {
            return this.togglePush();
        }
        if (this.busy) return;
        this.busy = true;
        try {
            const isOn = current === 'enabled' || current === 'open';
            const action = isOn
                ? resource === '/admin/registration' ? 'close' : 'disable'
                : resource === '/admin/registration' ? 'open' : 'enable';
            const res = await api.setToggle(this.cfg(), resource, action);
            if (res.error) { this.notify(res.error, 'err'); return; }
            const newStatus = res.data?.status;
            if (newStatus && this.settings) {
                applyToggleToSettings(this.settings, resource, newStatus);
            }
            this.notify(
                t('notify.toggle_arrow', {
                    service: toggleResourceLabel(resource),
                    status: toggleStatusLabel(newStatus),
                }),
            );
            if (RESTART_DEFERRAL_RESOURCES.has(resource) || res.data?.restart_required) {
                this.pendingRestart = true;
            }
        } finally { this.busy = false; }
    }

    async save(key: string, value: string) {
        if (this.preventProtected(key)) return;
        if (!this.canStartOperation()) return;
        const operation = this.beginOperation();
        const epoch = this.connectionEpoch;
        const origin = this.cfg();
        try {
            const res = await api.setSetting(origin, key, value);
            if (epoch !== this.connectionEpoch) return;
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (res.data?.restart_required) this.pendingRestart = true;
            this.notify(t('notify.updated', { key }));
            this.editingField = '';
            // Do not POST /admin/reload again. A confirmed remount already
            // switched the route; another reload would target a path that
            // may have just stopped serving. An unconfirmed change keeps the
            // current URL and remembers the saved one for reconnect.
            if (key === 'admin_path' && value) {
                const saved = (res.data?.value || value).trim();
                const outcome = this.commitAdminPath(saved, res.data, origin);
                if (!outcome.confirmed) return;
                this.notify(t('action.restarting'));
                this.watchAdminPath(epoch, { baseUrl: outcome.destination, token: origin.token }, false);
                return;
            }
            // Admin web UI path: server already remounted HTTP routes in setSetting; navigate only
            if (key === 'admin_web_path' && value) {
                const v = value.trim();
                const path = (v.startsWith('/') ? v : `/${v}`).replace(/\/+$/, '') || '/';
                this.pendingRestart = false;
                this.notify(t('action.restarting'));
                if (isViteDevShell() || !isEmbeddedAdminShell(this.baseUrl)) {
                    if (this.settings) {
                        this.settings.admin_web_path = {
                            ...this.settings.admin_web_path,
                            value: v,
                            is_set: true,
                        };
                    }
                    return;
                }
                const u = new URL(path + '/', window.location.origin);
                u.search = window.location.search;
                u.hash = window.location.hash;
                window.location.replace(u.toString());
                return;
            }
            // HTTP/HTTPS listener ports: restart immediately so the UI reconnects on the new port
            if ((key === 'http_port' || key === 'https_port') && res.data?.restart_required) {
                this.patchPortSettingAfterSave(key, value);
                this.syncConnectionBaseUrlWithSettings({ followListener: true });
                this.pendingRestart = false;
                await this.reload();
                return;
            }
            await this.refresh();
        } finally {
            this.finishOperation(operation);
        }
    }

    /** Update local settings snapshot so baseUrl can follow the new port before reload. */
    patchPortSettingAfterSave(key: 'http_port' | 'https_port', value: string) {
        if (!this.settings) return;
        if (key === 'https_port') {
            this.settings.https_port = { ...this.settings.https_port, value, is_set: true };
        } else {
            this.settings.http_port = { ...this.settings.http_port, value, is_set: true };
        }
    }

    patchPortSettingAfterReset(
        key: 'http_port' | 'https_port',
        res: Pick<SettingValue, 'key' | 'value' | 'is_set'>,
    ) {
        if (!this.settings) return;
        if (key === 'https_port') {
            this.settings.https_port = { ...this.settings.https_port, value: res.value, is_set: res.is_set };
        } else {
            this.settings.http_port = { ...this.settings.http_port, value: res.value, is_set: res.is_set };
        }
    }

    async reset(key: string) {
        if (this.preventProtected(key)) return;
        if (!this.canStartOperation()) return;
        const operation = this.beginOperation();
        const epoch = this.connectionEpoch;
        const origin = this.cfg();
        try {
            const res = await api.resetSetting(origin, key);
            if (epoch !== this.connectionEpoch) return;
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (res.data?.restart_required) this.pendingRestart = true;
            this.notify(t('notify.reset', { key }));
            if (key === 'admin_path') {
                const saved = (res.data?.value || '/api/admin').trim() || '/api/admin';
                const outcome = this.commitAdminPath(saved, res.data, origin);
                if (!outcome.confirmed) return;
                this.notify(t('action.restarting'));
                this.watchAdminPath(epoch, { baseUrl: outcome.destination, token: origin.token }, false);
                return;
            }
            if (key === 'admin_web_path') {
                this.pendingRestart = false;
                this.notify(t('action.restarting'));
                if (isViteDevShell() || !isEmbeddedAdminShell(this.baseUrl)) {
                    if (this.settings && res.data) {
                        this.settings.admin_web_path = {
                            key: res.data.key,
                            value: res.data.value,
                            is_set: res.data.is_set,
                        };
                    }
                    return;
                }
                const nextPath = res.data?.value?.trim()
                    ? normalizeAdminWebPath(res.data.value)
                    : '/admin';
                const u = new URL(`${nextPath}/`, window.location.origin);
                u.search = window.location.search;
                u.hash = window.location.hash;
                window.location.replace(u.toString());
                return;
            }
            if (
                (key === 'http_port' || key === 'https_port') &&
                res.data?.restart_required
            ) {
                this.patchPortSettingAfterReset(
                    key,
                    {
                        key: res.data.key,
                        value: res.data.value,
                        is_set: res.data.is_set,
                    },
                );
                this.syncConnectionBaseUrlWithSettings({ followListener: true });
                this.pendingRestart = false;
                await this.reload();
                return;
            }
            await this.refresh();
        } finally {
            this.finishOperation(operation);
        }
    }

    async reload() {
        this.reloading = true;
        const epoch = this.connectionEpoch;
        // Restart the process that is still mounted. Status polls use this
        // connection's saved path, captured now so a later edit cannot redirect
        // the result onto a URL this request did not probe.
        const mounted = this.cfg();
        const saved = this.pendingProbe();
        const probe = saved ?? mounted;
        const res = await api.reload(mounted);
        this.reloading = false;
        if (epoch !== this.connectionEpoch) return;
        if (res.error) { this.notify(res.error, 'err'); return; }
        if (!saved) this.pendingRestart = false;
        this.notify(t('action.restarting'));
        this.watchAdminPath(epoch, probe, saved !== null);
    }

    async togglePortAccess(localOnlySettingKey: string, currentAccess: string) {
        if (this.preventProtected(localOnlySettingKey)) return;
        if (this.busy) return;
        this.busy = true;
        try {
            if (currentAccess === 'public') {
                // Make local-only
                await api.setSetting(this.cfg(), localOnlySettingKey, 'true');
            } else {
                // Make public
                await api.resetSetting(this.cfg(), localOnlySettingKey);
            }
            this.pendingRestart = true;
            await this.loadSettings();
        } finally { this.busy = false; }
    }

    requestDelete(u: string) {
        this.confirmingDelete = this.confirmingDelete === u ? '' : u;
    }

    cancelDelete() {
        this.confirmingDelete = '';
    }

    async confirmDelete(u: string) {
        if (this.busy) return;
        this.busy = true;
        this.confirmingDelete = '';
        try {
            const res = await api.deleteAccount(this.cfg(), u);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.deleted', { username: u }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async createAccount() {
        if (this.busy) return;
        this.busy = true;
        this.newAccount = null;
        try {
            const res = await api.createAccount(this.cfg());
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (res.data) {
                this.newAccount = res.data;
                this.notify(t('notify.account_created', { email: res.data.email }));
                await this.refresh();
            }
        } finally { this.busy = false; }
    }

    dismissNewAccount() {
        this.newAccount = null;
    }

    async setDefaultQuota(maxBytes: number) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.setDefaultQuota(this.cfg(), maxBytes);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.quota_updated'));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async setUserQuota(username: string, maxBytes: number) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.setUserQuota(this.cfg(), username, maxBytes);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.quota_updated'));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async resetUserQuota(username: string) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.resetUserQuota(this.cfg(), username);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.quota_reset'));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async exportAccounts() {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.exportAccounts(this.cfg());
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (res.data) {
                const blob = new Blob([JSON.stringify(res.data.users, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `madmail-accounts-${new Date().toISOString().split('T')[0]}.json`;
                a.click();
                URL.revokeObjectURL(url);
                this.notify(t('notify.export_done', { count: String(res.data.total) }));
            }
        } catch (e) {
            this.notify(t('notify.export_failed', { error: String(e) }), 'err');
        } finally { this.busy = false; }
    }

    async importAccounts(file: File) {
        if (this.busy) return;
        this.busy = true;
        try {
            const text = await file.text();
            const users = JSON.parse(text);
            const res = await api.importAccounts(this.cfg(), users);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(
                t('notify.import_done', {
                    imported: String(res.data?.imported ?? 0),
                    skipped: String(res.data?.skipped ?? 0),
                }),
            );
            await this.refresh();
        } catch (e) {
            this.notify(t('notify.import_failed', { error: String(e) }), 'err');
        } finally { this.busy = false; }
    }

    async deleteAllAccounts() {
        if (!confirm(t('confirm.delete_all_accounts'))) return;
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.deleteAllAccounts(this.cfg());
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.delete_all_done', { count: String(res.data?.deleted ?? 0) }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async unblockUser(u: string) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.unblockUser(this.cfg(), u);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.unblocked', { username: u }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async unblockAllAccounts() {
        if (!confirm(t('confirm.unblock_all'))) return;
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.unblockAll(this.cfg());
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.unblock_all_done', { count: String(res.data?.unblocked ?? 0) }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async purge(action: string) {
        if (this.busy) return;
        const ckey = PURGE_CONFIRM_KEYS[action];
        if (!confirm(ckey ? t(ckey) : `${action}?`)) return;
        this.busy = true;
        try {
            const res = await api.purgeQueue(this.cfg(), action);
            if (res.error) { this.notify(res.error, 'err'); return; }
            const nk = PURGE_NOTIFY_KEYS[action];
            this.notify(
                t('notify.purge_done', {
                    action: nk ? t(nk) : action,
                }),
            );
        } finally { this.busy = false; }
    }

    startEdit(key: string, current: string) {
        if (this.preventProtected(key)) return;
        this.editingField = key;
        this.editValue = current;
    }

    async addEndpointOverride(lookupKey: string, targetHost: string, comment?: string) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.addDns(this.cfg(), lookupKey, targetHost, comment);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.endpoint_added', { key: lookupKey }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async deleteEndpointOverride(lookupKey: string) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.deleteDns(this.cfg(), lookupKey);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.endpoint_deleted', { key: lookupKey }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async addExchanger(name: string, url: string, pollInterval: number) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.addExchanger(this.cfg(), name, url, pollInterval);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.exchanger_added', { name }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async updateExchanger(name: string, updates: { enabled?: boolean; url?: string; poll_interval?: number }) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.updateExchanger(this.cfg(), name, updates);
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (updates.enabled !== undefined) {
                this.notify(
                    updates.enabled
                        ? t('notify.exchanger_enabled', { name })
                        : t('notify.exchanger_disabled', { name }),
                );
            } else {
                this.notify(t('notify.exchanger_updated', { name }));
            }
            await this.refresh();
        } finally { this.busy = false; }
    }

    async deleteExchanger(name: string) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.deleteExchanger(this.cfg(), name);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.exchanger_deleted', { name }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async createRegistrationToken(opts: { token?: string; max_uses?: number; comment?: string; expires_in?: string }) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.createRegistrationToken(this.cfg(), opts);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.token_created'));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async deleteRegistrationToken(token: string) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.deleteRegistrationToken(this.cfg(), token);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.token_deleted'));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async toggleAutoPurgeSeen() {
        if (this.preventProtected('auto_purge_seen')) return;
        if (this.busy) return;
        this.busy = true;
        try {
            const current = this.settings?.auto_purge_seen_enabled ?? 'disabled';
            const action = current === 'enabled' ? 'disable' : 'enable';
            const res = await api.setToggle(this.cfg(), '/admin/services/auto_purge_seen', action);
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (res.data?.status && this.settings) {
                applyToggleToSettings(this.settings, '/admin/services/auto_purge_seen', res.data.status);
            }
            this.notify(
                action === 'enable' ? t('notify.auto_purge_enabled') : t('notify.auto_purge_disabled'),
            );
        } finally { this.busy = false; }
    }

    pushRuntimeEnabled(): boolean {
        if (this.overview?.push != null) return this.overview.push.enabled;
        const mode = this.settings?.push_mode;
        if (mode) return mode !== 'off';
        return this.settings?.push_enabled === 'enabled';
    }

    async togglePush() {
        if (this.preventProtected('push_mode', 'push_enabled')) return;
        if (this.busy) return;
        this.busy = true;
        try {
            const current = this.pushRuntimeEnabled();
            const action = current ? 'disable' : 'auto';
            const res = await api.setToggle(this.cfg(), '/admin/services/push', action);
            if (res.error) {
                this.notify(res.error, 'err');
                return;
            }
            if (res.data?.restart_required) {
                this.pendingRestart = true;
            }
            if (this.settings) {
                if (res.data?.status) {
                    applyToggleToSettings(
                        this.settings,
                        '/admin/services/push',
                        res.data.status,
                    );
                }
                if (res.data?.mode) {
                    this.settings.push_mode = res.data.mode;
                }
            }
            this.notify(
                t('notify.toggle_arrow', {
                    service: toggleResourceLabel('/admin/services/push'),
                    status: toggleStatusLabel(res.data?.status),
                }),
            );
            await this.loadOverview({ force: true });
        } finally {
            this.busy = false;
        }
    }

    async toggleMessageRetention() {
        if (this.preventProtected('message_retention_enabled')) return;
        if (this.busy || !this.overview?.message_retention) return;
        this.busy = true;
        try {
            const current = this.overview.message_retention.enabled;
            const action = current ? 'disable' : 'enable';
            const res = await api.setToggle(
                this.cfg(),
                '/admin/services/message_retention',
                action,
            );
            if (res.error) {
                this.notify(res.error, 'err');
                return;
            }
            this.notify(
                action === 'enable'
                    ? t('notify.message_retention_enabled')
                    : t('notify.message_retention_disabled'),
            );
            await this.loadOverview({ force: true });
        } finally {
            this.busy = false;
        }
    }

    async setMessageRetentionDays(days: number) {
        if (this.preventProtected('message_retention')) return;
        if (this.busy || !this.overview?.message_retention) return;
        this.busy = true;
        try {
            const value = `${days}d`;
            const res = await api.setSetting(this.cfg(), 'message_retention', value);
            if (res.error) {
                this.notify(res.error, 'err');
                return;
            }
            this.notify(t('notify.message_retention_days', { days: String(days) }));
            await this.loadOverview({ force: true });
        } finally {
            this.busy = false;
        }
    }

    async toggleTokenRequired() {
        if (this.preventProtected('registration_token_required')) return;
        if (this.busy) return;
        this.busy = true;
        try {
            const current = this.settings?.registration_token_required ?? 'disabled';
            const action = current === 'enabled' ? 'disable' : 'enable';
            const res = await api.setToggle(this.cfg(), '/admin/settings/registration_token_required', action);
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (res.data?.status && this.settings) {
                this.settings.registration_token_required = res.data.status;
            }
            this.notify(
                action === 'enable' ? t('notify.reg_tokens_required_on') : t('notify.reg_tokens_required_off'),
            );
        } finally { this.busy = false; }
    }

    async toggleSharedPort(proto: 'imap' | 'smtp') {
        if (this.preventProtected(`shared_port_${proto}`)) return;
        if (this.busy) return;
        this.busy = true;
        try {
            const key = proto === 'imap' ? 'shared_port_imap' : 'shared_port_smtp';
            const action = this.settings?.[key] ? 'disable' : 'enable';
            const res = await api.setToggle(this.cfg(), `/admin/settings/${key}`, action);
            if (res.error) { this.notify(res.error, 'err'); return; }
            if (res.data?.status && this.settings) {
                this.settings[key] = res.data.status === 'enabled';
            }
            if (res.data?.restart_required) this.pendingRestart = true;
            this.notify(
                t('notify.toggle_arrow', {
                    service: t(`svc.shared_port_${proto}`),
                    status: toggleStatusLabel(res.data?.status),
                }),
            );
        } finally { this.busy = false; }
    }

    async checkServerUpdate() {
        if (this.checkingUpdates) return;
        this.checkingUpdates = true;
        try {
            const res = await fetch('https://api.github.com/repos/themadorg/madmail/releases/latest');
            if (res.ok) {
                const data = await res.json();
                this.latestServerVersion = data.tag_name;
                // If the version is different, show a notification
                if (this.hasUpdate) {
                    this.notify(t('notify.update_available_short', { version: data.tag_name }), 'ok');
                } else {
                    this.notify(t('notify.already_latest', { version: data.tag_name }));
                }
            } else {
                throw new Error(t('notify.github_unreachable'));
            }
        } catch (e) {
            this.notify(t('notify.update_check_failed', { error: String(e) }), 'err');
        } finally {
            this.checkingUpdates = false;
        }
    }

    // --- Federation ---
    async setFederationPolicy(policy: string) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.setFederationSettings(this.cfg(), { policy });
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.federation_policy', { policy }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async toggleFederationEnabled() {
        if (this.preventProtected('federation_enabled')) return;
        if (this.busy) return;
        this.busy = true;
        try {
            const enabled = !(this.federationSettings?.enabled ?? false);
            const res = await api.setFederationSettings(this.cfg(), { enabled });
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(enabled ? t('notify.federation_on') : t('notify.federation_off'));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async addFederationRule(domain: string) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.addFederationRule(this.cfg(), domain);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.fed_rule_added', { domain }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    async deleteFederationRule(domain: string) {
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.deleteFederationRule(this.cfg(), domain);
            if (res.error) { this.notify(res.error, 'err'); return; }
            this.notify(t('notify.fed_rule_removed', { domain }));
            await this.refresh();
        } finally { this.busy = false; }
    }

    /** Whether the connected server exposes federation body size settings. */
    get federationSizeSupported(): boolean {
        return (
            this.federationSize != null ||
            this.federationSettings?.federation_size_effective != null
        );
    }

    federationSizeDisplay(): { effective: string; configured: string | null; hasOverride: boolean } {
        const fromSize = this.federationSize;
        const fromSettings = this.federationSettings;
        const effective =
            fromSize?.effective ??
            fromSettings?.federation_size_effective ??
            '70M';
        const configured =
            fromSize?.max_federation_size ??
            fromSettings?.max_federation_size ??
            null;
        const hasOverride = Boolean(configured?.trim());
        return { effective, configured: configured?.trim() || null, hasOverride };
    }

    startEditFederationSize() {
        const { effective, configured } = this.federationSizeDisplay();
        this.federationSizeEditValue = configured ?? effective;
        this.editingFederationSize = true;
    }

    cancelEditFederationSize() {
        this.editingFederationSize = false;
        this.federationSizeEditValue = '';
    }

    async saveFederationSize() {
        if (this.preventProtected('max_federation_size')) return;
        const size = this.federationSizeEditValue.trim();
        if (!size || this.busy) return;
        this.busy = true;
        try {
            const res = await api.setFederationSize(this.cfg(), size);
            if (res.error) {
                this.notify(res.error, 'err');
                return;
            }
            if (res.data) this.federationSize = res.data;
            this.editingFederationSize = false;
            this.notify(t('notify.federation_size_set', { size: res.data?.effective ?? size }));
            await this.loadFederationSettings();
        } finally {
            this.busy = false;
        }
    }

    async resetFederationSize() {
        if (this.preventProtected('max_federation_size')) return;
        if (this.busy) return;
        this.busy = true;
        try {
            const res = await api.resetFederationSize(this.cfg());
            if (res.error) {
                this.notify(res.error, 'err');
                return;
            }
            if (res.data) this.federationSize = res.data;
            this.editingFederationSize = false;
            this.notify(
                t('notify.federation_size_reset', {
                    size: res.data?.effective ?? '',
                }),
            );
            await this.loadFederationSettings();
        } finally {
            this.busy = false;
        }
    }
}

export const store = new AdminState();
