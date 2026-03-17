"use client";

import { useEffect, useState, useCallback } from "react";
import { type Address, formatUnits } from "viem";
import { publicClient, TIP20_ABI } from "@/lib/tempo";
import { getStoredTokens, removeToken, type StoredToken } from "@/lib/token-store";

interface Props {
  accountAddress: Address;
  tokens: StoredToken[];
  onTokensChanged: () => void;
}

interface TokenBalance {
  token: StoredToken;
  balance: bigint;
  formatted: string;
}

export default function TokenBalances({ accountAddress, tokens, onTokensChanged }: Props) {
  const [balances, setBalances] = useState<TokenBalance[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBalances = useCallback(async () => {
    if (tokens.length === 0) {
      setBalances([]);
      setLoading(false);
      return;
    }

    try {
      const results = await Promise.all(
        tokens.map(async (token) => {
          try {
            const balance = await publicClient.readContract({
              address: token.address,
              abi: TIP20_ABI,
              functionName: "balanceOf",
              args: [accountAddress],
            });
            return {
              token,
              balance: balance as bigint,
              formatted: formatUnits(balance as bigint, token.decimals),
            };
          } catch {
            return { token, balance: 0n, formatted: "0" };
          }
        })
      );
      setBalances(results);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, [accountAddress, tokens]);

  useEffect(() => {
    fetchBalances();
    const interval = setInterval(fetchBalances, 10_000);
    return () => clearInterval(interval);
  }, [fetchBalances]);

  function handleRemove(address: Address) {
    removeToken(address);
    onTokensChanged();
  }

  if (loading) {
    return <div className="text-sm text-zinc-400 py-4">Loading balances...</div>;
  }

  if (balances.length === 0) {
    return (
      <div className="text-sm text-zinc-400 py-4 text-center">
        No tokens added yet. Add a TIP-20 token below.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {balances.map(({ token, formatted }) => (
        <div
          key={token.address}
          className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-3"
        >
          <div>
            <div className="font-medium text-zinc-900">{token.symbol}</div>
            <div className="text-xs text-zinc-400">{token.name}</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-lg font-semibold text-zinc-900 tabular-nums">
              {Number(formatted).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 6,
              })}
            </span>
            <button
              onClick={() => handleRemove(token.address)}
              className="text-zinc-300 hover:text-red-500 transition-colors text-sm"
              title="Remove token"
            >
              x
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
