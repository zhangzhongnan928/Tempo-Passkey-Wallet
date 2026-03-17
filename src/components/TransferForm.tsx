"use client";

import { useState } from "react";
import { isAddress, parseUnits, toHex, type Address, type Hex } from "viem";
import { Account, TIP20_ABI, createTempoWalletClient } from "@/lib/tempo";
import { type StoredToken } from "@/lib/token-store";

interface Props {
  account: ReturnType<typeof Account.fromWebAuthnP256>;
  tokens: StoredToken[];
  feeToken: Address;
}

export default function TransferForm({ account, tokens, feeToken }: Props) {
  const [selectedToken, setSelectedToken] = useState<Address | "">(
    tokens[0]?.address ?? ""
  );
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [status, setStatus] = useState<"idle" | "pending" | "success" | "error">("idle");
  const [txHash, setTxHash] = useState<Hex | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleTransfer() {
    setError(null);
    setTxHash(null);

    if (!selectedToken) {
      setError("Select a token");
      return;
    }
    if (!isAddress(recipient)) {
      setError("Invalid recipient address");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      setError("Enter a valid amount");
      return;
    }

    const token = tokens.find(
      (t) => t.address.toLowerCase() === selectedToken.toLowerCase()
    );
    if (!token) {
      setError("Token not found");
      return;
    }

    setStatus("pending");
    try {
      const walletClient = createTempoWalletClient(account, feeToken);
      const parsedAmount = parseUnits(amount, token.decimals);

      let hash: Hex;

      if (memo.trim()) {
        // Use transferWithMemo for TIP-20 memo support (bytes32)
        const memoBytes = toHex(memo.trim(), { size: 32 });
        hash = await walletClient.writeContract({
          address: token.address,
          abi: TIP20_ABI,
          functionName: "transferWithMemo",
          args: [recipient as Address, parsedAmount, memoBytes],
        });
      } else {
        hash = await walletClient.writeContract({
          address: token.address,
          abi: TIP20_ABI,
          functionName: "transfer",
          args: [recipient as Address, parsedAmount],
        });
      }

      setTxHash(hash);
      setStatus("success");
      setAmount("");
      setRecipient("");
      setMemo("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer failed");
      setStatus("error");
    }
  }

  if (tokens.length === 0) {
    return (
      <p className="text-sm text-zinc-400 text-center py-4">
        Add a token first to send transfers.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <select
        value={selectedToken}
        onChange={(e) => setSelectedToken(e.target.value as Address)}
        className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-300"
      >
        <option value="">Select token</option>
        {tokens.map((t) => (
          <option key={t.address} value={t.address}>
            {t.symbol} - {t.name}
          </option>
        ))}
      </select>

      <input
        type="text"
        placeholder="Recipient address (0x...)"
        value={recipient}
        onChange={(e) => setRecipient(e.target.value)}
        className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-300"
      />

      <input
        type="text"
        placeholder="Amount"
        value={amount}
        onChange={(e) => {
          const val = e.target.value;
          if (val === "" || /^\d*\.?\d*$/.test(val)) setAmount(val);
        }}
        className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-300"
      />

      <input
        type="text"
        placeholder="Memo (optional, e.g. INV-12345)"
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
        maxLength={31}
        className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-300"
      />
      {memo && (
        <p className="text-xs text-zinc-400">
          {memo.length}/31 bytes &middot; Stored onchain as bytes32 in TransferWithMemo event
        </p>
      )}

      <button
        onClick={handleTransfer}
        disabled={status === "pending"}
        className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 transition-colors"
      >
        {status === "pending" ? "Confirm on your device..." : memo ? "Send with Memo" : "Send"}
      </button>

      {status === "success" && txHash && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Transfer sent!{" "}
          <a
            href={`https://explore.tempo.xyz/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            View on explorer
          </a>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
      )}
    </div>
  );
}
