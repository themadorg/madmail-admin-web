export interface DirectPushSettings {
    enabled: boolean;
    contact: string;
    origin: string;
    public_key: string | null;
    mailboxes: string[];
}

// Send only the Web Push fields, never extra data from the clipboard.
export function subscriptionRequest(mailbox: string, raw: string) {
    const data = JSON.parse(raw);
    const endpoint = data?.endpoint;
    const { p256dh, auth } = data?.keys ?? {};
    if (![endpoint, p256dh, auth].every(v => typeof v === 'string' && v.length > 0)) {
        throw new Error('Invalid subscription');
    }
    return { action: 'add', mailbox: mailbox.trim(), subscription: { endpoint, keys: { p256dh, auth } } };
}
