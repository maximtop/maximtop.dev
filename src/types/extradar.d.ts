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

export type Store = keyof Extension['stores'];
