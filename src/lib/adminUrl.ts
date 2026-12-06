import type { AllSettings } from '$lib/api';

export type AdminApiProtocol = 'https:' | 'http:';

/** True for localhost, 127.0.0.0/8 and [::1], where madmail's admin listener is plain HTTP. */
export function isLoopbackAdminHost(urlOrRest: string): boolean {
    const host = urlOrRest
        .trim()
        .replace(/^[a-z]+:\/\//i, '')
        .replace(/^\/+/, '')
        .split(/[/?#]/)[0]
        .replace(/^.*@/, '')
        .replace(/:\d+$/, '')
        .replace(/^\[|\]$/g, '')
        .toLowerCase();
    return host === 'localhost' || host === '::1' || /^127\.\d+\.\d+\.\d+$/.test(host);
}

/** HTTPS, except for loopback hosts. */
function defaultProtocolFor(rest: string): AdminApiProtocol {
    return isLoopbackAdminHost(rest) ? 'http:' : 'https:';
}

/** Split a stored or pasted admin API URL into protocol + host/path. */
export function splitAdminApiUrl(input: string): { protocol: AdminApiProtocol; rest: string } {
    const trimmed = input.trim();
    if (!trimmed) return { protocol: 'https:', rest: '' };

    if (/^https?:\/\//i.test(trimmed)) {
        try {
            const u = new URL(trimmed);
            const rest = `${u.host}${u.pathname}${u.search}${u.hash}`.replace(/\/+$/, '');
            return { protocol: u.protocol as AdminApiProtocol, rest };
        } catch {
            const m = trimmed.match(/^(https?):\/\/(.*)$/i);
            if (m) {
                return {
                    protocol: `${m[1].toLowerCase()}:` as AdminApiProtocol,
                    rest: m[2].replace(/\/+$/, ''),
                };
            }
        }
    }

    if (trimmed.startsWith('//')) {
        const rest = trimmed.slice(2).replace(/\/+$/, '');
        return { protocol: defaultProtocolFor(rest), rest };
    }

    const rest = trimmed.replace(/\/+$/, '');
    return { protocol: defaultProtocolFor(rest), rest };
}

/** Build a full admin API URL from the login protocol selector and host/path field. */
export function buildAdminApiUrl(protocol: AdminApiProtocol, rest: string): string {
    const trimmed = rest.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) {
        return normalizeAdminApiUrl(trimmed);
    }
    return normalizeAdminApiUrl(`${protocol}//${trimmed.replace(/^\/+/, '')}`, protocol);
}

/**
 * Ensure the admin API URL has a protocol. Defaults to HTTPS when omitted
 * (matches madmail admin-token output and typical deployments), or HTTP for
 * loopback hosts, where the local admin listener has no TLS.
 */
export function normalizeAdminApiUrl(input: string, defaultProtocol?: AdminApiProtocol): string {
    const trimmed = input.trim();
    if (!trimmed) return '';
    defaultProtocol ??= defaultProtocolFor(trimmed);

    let candidate = trimmed;
    if (!/^https?:\/\//i.test(candidate)) {
        if (candidate.startsWith('//')) {
            candidate = `${defaultProtocol}${candidate}`;
        } else {
            candidate = `${defaultProtocol}//${candidate.replace(/^\/+/, '')}`;
        }
    }

    try {
        const u = new URL(candidate);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') {
            return candidate.replace(/\/+$/, '');
        }
        return u.toString().replace(/\/+$/, '');
    } catch {
        return candidate.replace(/\/+$/, '');
    }
}

/** Normalize an admin-web mount path (`/admin`, `/secret`, …). */
export function normalizeAdminWebPath(raw: string): string {
    const trimmed = raw.trim();
    const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return withSlash.replace(/\/+$/, '') || '/';
}

/** True when `pathname` is the SPA root or a client route under `adminWebPath`. */
export function isUnderAdminWebPath(pathname: string, adminWebPath: string): boolean {
    const prefix = normalizeAdminWebPath(adminWebPath);
    const cur = pathname.replace(/\/+$/, '') || '/';
    if (cur === prefix) {
        return true;
    }
    return cur.startsWith(`${prefix}/`);
}

export interface AdminBaseUrlSyncOptions {
    /**
     * Copy `smtp_hostname` and the HTTP(S) listen port onto the URL.
     * Overview and settings refresh leave this off so a reverse proxy in
     * front of a custom listen port keeps the origin that loaded the page.
     * The ports screen turns it on after the operator changes that listener.
     */
    followListener?: boolean;
}

/**
 * Recompute the admin API base URL. `admin_path` always follows the server.
 * Host and port follow `smtp_hostname` and the listen port only when
 * `followListener` is set, which is the madmail admin-token shape.
 */
export function applySettingsToAdminBaseUrl(
    current: string,
    settings: AllSettings,
    options?: AdminBaseUrlSyncOptions,
): string {
    let u: URL;
    try {
        u = new URL(current);
    } catch {
        return current;
    }

    if (options?.followListener) {
        if (settings.smtp_hostname.is_set && settings.smtp_hostname.value?.trim()) {
            u.hostname = settings.smtp_hostname.value.trim();
        }

        if (u.protocol === 'https:') {
            if (settings.https_port.is_set && settings.https_port.value) {
                const p = settings.https_port.value.trim();
                u.port = p === '443' ? '' : p;
            }
        } else if (u.protocol === 'http:') {
            if (settings.http_port.is_set && settings.http_port.value) {
                const p = settings.http_port.value.trim();
                u.port = p === '80' ? '' : p;
            }
        }
    }

    if (settings.admin_path.is_set && settings.admin_path.value?.trim()) {
        const pv = settings.admin_path.value.trim();
        u.pathname = pv.startsWith('/') ? pv : `/${pv}`;
    }

    return u.toString().replace(/\/+$/, '');
}
