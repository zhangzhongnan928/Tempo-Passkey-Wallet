"use client";

import { useState } from "react";
import { isAddress, type Address } from "viem";
import { publicClient, TIP20_ABI, DEFAULT_TOKENS } from "@/lib/tempo";
import { storeToken, getStoredTokens } from "@/lib/token-store";

interface Props {
  onTokenAdded: () => void;
}

export default function AddToken({ onTokenAdded }: Props) {
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd() {
    setError(null);

    if (!isAddress(address)) {
      setError("Invalid address");
      return;
    }

    const existing = getStoredTokens();
    if (existing.some((t) => t.address.toLowerCase() === address.toLowerCase())) {
      setError("Token already added");
      return;
    }

    setLoading(true);
    try {
      const [name, symbol, decimals] = await Promise.all([
        publicClient.readContract({
          address: address as Address,
          abi: TIP20_ABI,
          functionName: "name",
        }),
        publicClient.readContract({
          address: address as Address,
          abi: TIP20_ABI,
          functionName: "symbol",
        }),
        publicClient.readContract({
          address: address as Address,
          abi: TIP20_ABI,
          functionName: "decimals",
        }),
      ]);

      storeToken({
        address: address as Address,
        name: name as string,
        symbol: symbol as string,
        decimals: Number(decimals),
      });

      setAddress("");
      onTokenAdded();
    } catch {
      setError("Failed to fetch token info. Is this a valid TIP-20 address?");
    } finally {
      setLoading(false);
    }
  }

  function handleAddDefault(token: (typeof DEFAULT_TOKENS)[number]) {
    const existing = getStoredTokens();
    if (existing.some((t) => t.address.toLowerCase() === token.address.toLowerCase())) return;

    storeToken({
      address: token.address,
      name: token.name,
      symbol: token.symbol,
      decimals: 6,
    });
    onTokenAdded();
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap">
        {DEFAULT_TOKENS.map((token) => (
          <button
            key={token.address}
            onClick={() => handleAddDefault(token)}
            className="rounded-md border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition-colors"
          >
            + {token.symbol}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Or paste TIP-20 token address (0x...)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-300"
        />
        <button
          onClick={handleAdd}
          disabled={loading || !address}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 transition-colors"
        >
          {loading ? "..." : "Add"}
        </button>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
