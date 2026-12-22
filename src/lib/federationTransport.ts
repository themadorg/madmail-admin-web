/** Outbound federation transports, in the order the server tries them. */
export const FEDERATION_TRANSPORTS = ['https', 'http', 'smtp'] as const;
export type FederationTransport = (typeof FEDERATION_TRANSPORTS)[number];

export type TransportMode = 'allow' | 'block';
/** Mode of one transport in a domain override. `inherit` follows the global mode. */
export type OverrideMode = TransportMode | 'inherit';

export type TransportModes = Record<FederationTransport, TransportMode>;
export type OverrideModes = Record<FederationTransport, OverrideMode>;

/** Entry of `transport_overrides`: only the overridden transports are present. */
export type TransportOverride = { domain: string } & Partial<TransportModes>;

/** Every transport of an override, with `inherit` for the missing ones. */
export function overrideModes(override: Partial<TransportModes>): OverrideModes {
    return {
        https: override.https ?? 'inherit',
        http: override.http ?? 'inherit',
        smtp: override.smtp ?? 'inherit',
    };
}

/** Mode delivery uses for a domain: its override where set, else the global mode. */
export function effectiveModes(
    global: TransportModes,
    override: Partial<TransportModes>,
): TransportModes {
    return {
        https: override.https ?? global.https,
        http: override.http ?? global.http,
        smtp: override.smtp ?? global.smtp,
    };
}

export function allBlocked(modes: TransportModes): boolean {
    return FEDERATION_TRANSPORTS.every((name) => modes[name] === 'block');
}

/** An override that inherits everything stores nothing on the server. */
export function inheritsAll(modes: OverrideModes): boolean {
    return FEDERATION_TRANSPORTS.every((name) => modes[name] === 'inherit');
}
