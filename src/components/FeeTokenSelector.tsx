"use client";

import type { Address } from "viem";
import { DEFAULT_TOKENS } from "@/lib/tempo";
import { type StoredToken } from "@/lib/token-store";

interface Props {
  feeToken: Address;
  onFeeTokenChange: (token: Address) => void;
  userTokens: StoredToken[];
}

export default function FeeTokenSelector({ feeToken, onFeeTokenChange, userTokens }: Props) {
  // Combine default tokens with user-added ones, deduplicated
  const allTokens = [...DEFAULT_TOKENS];
  for (const ut of userTokens) {
    if (!allTokens.some((t) => t.address.toLowerCase() === ut.address.toLowerCase())) {
      allTokens.push({ name: ut.name, symbol: ut.symbol, address: ut.address });
    }
  }

  return (
    <div className="flex items-center gap-2">
      <label className="text-xs text-zinc-500 whitespace-nowrap">Gas fee token:</label>
      <select
        value={feeToken}
        onChange={(e) => onFeeTokenChange(e.target.value as Address)}
        className="flex-1 rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-300"
      >
        {allTokens.map((t) => (
          <option key={t.address} value={t.address}>
            {t.symbol} — {t.name}
          </option>
        ))}
      </select>
    </div>
  );
}
