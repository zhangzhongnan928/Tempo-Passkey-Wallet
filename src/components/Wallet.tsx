"use client";

import { useState, useCallback, useEffect } from "react";
import type { Address } from "viem";
import { Account } from "@/lib/tempo";
import { clearAllCredentials } from "@/lib/credential-store";
import { getStoredTokens, type StoredToken } from "@/lib/token-store";
import { getStoredFeeToken, setStoredFeeToken } from "@/lib/fee-token-store";
import TokenBalances from "./TokenBalances";
import AddToken from "./AddToken";
import TransferForm from "./TransferForm";
import ParallelTransferForm from "./ParallelTransferForm";
import FeeTokenSelector from "./FeeTokenSelector";

interface Props {
  account: ReturnType<typeof Account.fromWebAuthnP256>;
  onSignOut: () => void;
}

type Tab = "balances" | "send" | "parallel";

export default function Wallet({ account, onSignOut }: Props) {
  const [tab, setTab] = useState<Tab>("balances");
  const [tokens, setTokens] = useState<StoredToken[]>([]);
  const [feeToken, setFeeToken] = useState<Address>(getStoredFeeToken());

  const refreshTokens = useCallback(() => {
    setTokens(getStoredTokens());
  }, []);

  useEffect(() => {
    refreshTokens();
  }, [refreshTokens]);

  function handleFeeTokenChange(token: Address) {
    setFeeToken(token);
    setStoredFeeToken(token);
  }

  const address = account.address;
  const shortAddress = `${address.slice(0, 6)}...${address.slice(-4)}`;

  function handleSignOut() {
    clearAllCredentials();
    onSignOut();
  }

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-zinc-900">Tempo Wallet</h2>
          <button
            onClick={() => navigator.clipboard.writeText(address)}
            className="text-sm text-zinc-500 hover:text-zinc-700 font-mono transition-colors"
            title="Copy address"
          >
            {shortAddress}
          </button>
        </div>
        <button
          onClick={handleSignOut}
          className="text-sm text-zinc-400 hover:text-red-500 transition-colors"
        >
          Sign out
        </button>
      </div>

      {/* Fee Token Selector */}
      <FeeTokenSelector
        feeToken={feeToken}
        onFeeTokenChange={handleFeeTokenChange}
        userTokens={tokens}
      />

      {/* Tabs */}
      <div className="flex border-b border-zinc-200">
        <button
          onClick={() => setTab("balances")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            tab === "balances"
              ? "border-zinc-900 text-zinc-900"
              : "border-transparent text-zinc-400 hover:text-zinc-600"
          }`}
        >
          Balances
        </button>
        <button
          onClick={() => setTab("send")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            tab === "send"
              ? "border-zinc-900 text-zinc-900"
              : "border-transparent text-zinc-400 hover:text-zinc-600"
          }`}
        >
          Send
        </button>
        <button
          onClick={() => setTab("parallel")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            tab === "parallel"
              ? "border-zinc-900 text-zinc-900"
              : "border-transparent text-zinc-400 hover:text-zinc-600"
          }`}
        >
          Parallel
        </button>
      </div>

      {/* Content */}
      {tab === "balances" && (
        <div className="space-y-6">
          <TokenBalances
            accountAddress={address as Address}
            tokens={tokens}
            onTokensChanged={refreshTokens}
          />
          <div>
            <h3 className="text-sm font-medium text-zinc-700 mb-2">Add Token</h3>
            <AddToken onTokenAdded={refreshTokens} />
          </div>
        </div>
      )}

      {tab === "send" && (
        <TransferForm account={account} tokens={tokens} feeToken={feeToken} />
      )}

      {tab === "parallel" && (
        <ParallelTransferForm account={account} tokens={tokens} feeToken={feeToken} />
      )}

      {/* Network badge */}
      <div className="flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-500">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
          Tempo Testnet (Moderato)
        </span>
      </div>
    </div>
  );
}
