import { NetworkConfig } from '../src/types';
export declare const NETWORKS: Record<string, NetworkConfig>;
export declare const HYPERLIQUID_CONFIG: {
    mainnet: {
        apiUrl: string;
        wsUrl: string;
    };
    testnet: {
        apiUrl: string;
        wsUrl: string;
    };
};
export declare const FEE_TIERS: {
    LOWEST: number;
    LOW: number;
    MEDIUM: number;
    HIGH: number;
};
export declare const DEFAULT_LEVERAGE = 10;
export declare const DEFAULT_STOP_LOSS_PERCENT = 5;
//# sourceMappingURL=networks.d.ts.map