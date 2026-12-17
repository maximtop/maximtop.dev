// Generated from Extension Radar /api/v1/openapi.json.

/**
 * Published extension and its monitored store listings.
 */
export interface Extension {
    /**
     * Permanent product identifier.
     */
    slug: string;

    /**
     * Product display name.
     */
    name: string;

    /**
     * Unmonitored stores are omitted.
     */
    stores: {
        chrome?: StoreStatus;
        edge?: StoreStatus;
        firefox?: StoreStatus;
    };
}

/**
 * Last confirmed observation for one store.
 */
export interface StoreStatus {
    /**
     * Exact store version, including trailing zeros. Null until the first success.
     */
    version: string | null;

    /**
     * UTC time of the last successful check. Null until the first success.
     */
    checkedAt: string | null;

    /**
     * True before the first success, after a failed check or when the last success is at least an hour old.
     */
    stale: boolean;
}

/**
 * Published observations keyed by store and extension ID.
 *
 * This interface was referenced by `Extension`'s JSON-Schema
 * via the `definition` "Versions".
 */
export interface Versions {
    chrome?: VersionsById;
    edge?: VersionsById;
    firefox?: VersionsById;
}
export interface VersionsById {
    [k: string]: StoreStatus;
}

export type Store = keyof Extension['stores'];
