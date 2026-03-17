"use client";

import { useState } from "react";
import {
  isAddress,
  parseUnits,
  toHex,
  encodeFunctionData,
  type Address,
  type Hex,
} from "viem";
import { Account, createTempoWalletClient, TIP20_ABI } from "@/lib/tempo";
import { type StoredToken } from "@/lib/token-store";

interface Props {
  account: ReturnType<typeof Account.fromWebAuthnP256>;
  tokens: StoredToken[];
  feeToken: Address;
}

interface TransferRow {
  id: number;
  token: Address | "";
  recipient: string;
  amount: string;
  memo: string;
}

interface TxResult {
  index: number;
  status: "success" | "error" | "signing";
  hash?: Hex;
  error?: string;
}

type SendMode = "batch" | "parallel";

let nextId = 1;

function emptyRow(): TransferRow {
  return { id: nextId++, token: "", recipient: "", amount: "", memo: "" };
}

export default function ParallelTransferForm({ account, tokens, feeToken }: Props) {
  const [rows, setRows] = useState<TransferRow[]>([emptyRow(), emptyRow()]);
  const [mode, setMode] = useState<SendMode>("batch");
  const [status, setStatus] = useState<"idle" | "pending" | "done">("idle");
  const [signingIndex, setSigningIndex] = useState<number | null>(null);
  const [results, setResults] = useState<TxResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  function updateRow(id: number, patch: Partial<TransferRow>) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function addRow() {
    setRows((prev) => [...prev, emptyRow()]);
  }

  function removeRow(id: number) {
    setRows((prev) => (prev.length > 2 ? prev.filter((r) => r.id !== id) : prev));
  }

  function validate(): string | null {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.token) return `Row ${i + 1}: select a token`;
      if (!isAddress(r.recipient)) return `Row ${i + 1}: invalid recipient address`;
      if (!r.amount || Number(r.amount) <= 0) return `Row ${i + 1}: enter a valid amount`;
    }
    return null;
  }

  function buildCallData(row: TransferRow) {
    const token = tokens.find(
      (t) => t.address.toLowerCase() === row.token.toLowerCase()
    )!;
    const parsedAmount = parseUnits(row.amount, token.decimals);

    if (row.memo.trim()) {
      const memoBytes = toHex(row.memo.trim(), { size: 32 });
      return {
        to: token.address,
        data: encodeFunctionData({
          abi: TIP20_ABI,
          functionName: "transferWithMemo",
          args: [row.recipient as Address, parsedAmount, memoBytes],
        }),
      };
    }
    return {
      to: token.address,
      data: encodeFunctionData({
        abi: TIP20_ABI,
        functionName: "transfer",
        args: [row.recipient as Address, parsedAmount],
      }),
    };
  }

  // Batch mode: bundle all transfers into a single Tempo transaction (one passkey prompt)
  async function handleBatchSend() {
    setError(null);
    setResults([]);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setStatus("pending");
    try {
      const walletClient = createTempoWalletClient(account, feeToken);
      const calls = rows.map((row) => buildCallData(row));

      // Use Tempo's native batch transaction: a single sendTransaction
      // with a `calls` array. One passkey signature, atomic execution.
      const hash = await walletClient.sendTransaction({
        calls,
      } as any);

      // All rows share the same tx hash in batch mode
      const txResults: TxResult[] = rows.map((_, index) => ({
        index,
        status: "success" as const,
        hash,
      }));

      setResults(txResults);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Batch transfer failed");
      setStatus("done");
    }
  }

  // Parallel mode: sign each tx sequentially (WebAuthn limitation), but they
  // execute in parallel on-chain via expiring nonces (TIP-1009).
  async function handleParallelSend() {
    setError(null);
    setResults([]);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setStatus("pending");
    const walletClient = createTempoWalletClient(account, feeToken);
    const txResults: TxResult[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      setSigningIndex(i);

      try {
        const token = tokens.find(
          (t) => t.address.toLowerCase() === row.token.toLowerCase()
        )!;
        const parsedAmount = parseUnits(row.amount, token.decimals);

        let hash: Hex;
        if (row.memo.trim()) {
          const memoBytes = toHex(row.memo.trim(), { size: 32 });
          hash = await walletClient.writeContract({
            address: token.address,
            abi: TIP20_ABI,
            functionName: "transferWithMemo",
            args: [row.recipient as Address, parsedAmount, memoBytes],
          });
        } else {
          hash = await walletClient.writeContract({
            address: token.address,
            abi: TIP20_ABI,
            functionName: "transfer",
            args: [row.recipient as Address, parsedAmount],
          });
        }

        txResults.push({ index: i, status: "success", hash });
      } catch (err) {
        txResults.push({
          index: i,
          status: "error",
          error: err instanceof Error ? err.message : "Failed",
        });
      }

      // Update results progressively
      setResults([...txResults]);
    }

    setSigningIndex(null);
    setStatus("done");
  }

  function handleSend() {
    if (mode === "batch") {
      handleBatchSend();
    } else {
      handleParallelSend();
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
    <div className="space-y-4">
      {/* Mode toggle */}
      <div className="flex rounded-lg border border-zinc-200 p-0.5">
        <button
          onClick={() => setMode("batch")}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === "batch"
              ? "bg-zinc-900 text-white"
              : "text-zinc-500 hover:text-zinc-700"
          }`}
        >
          Batch (1 signature)
        </button>
        <button
          onClick={() => setMode("parallel")}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === "parallel"
              ? "bg-zinc-900 text-white"
              : "text-zinc-500 hover:text-zinc-700"
          }`}
        >
          Parallel (separate txs)
        </button>
      </div>

      <p className="text-xs text-zinc-500">
        {mode === "batch"
          ? "Bundle all transfers into a single atomic transaction. One passkey prompt, all-or-nothing execution."
          : "Send each transfer as a separate transaction. Signs one at a time, but they execute concurrently on-chain via expiring nonces."}
      </p>

      <div className="space-y-3">
        {rows.map((row, i) => (
          <div
            key={row.id}
            className={`rounded-lg border p-3 space-y-2 transition-colors ${
              signingIndex === i
                ? "border-blue-400 bg-blue-50/50"
                : "border-zinc-200"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-500">
                Transfer {i + 1}
                {signingIndex === i && (
                  <span className="ml-2 text-blue-600">Signing...</span>
                )}
              </span>
              {rows.length > 2 && (
                <button
                  onClick={() => removeRow(row.id)}
                  className="text-xs text-zinc-300 hover:text-red-500 transition-colors"
                >
                  Remove
                </button>
              )}
            </div>

            <select
              value={row.token}
              onChange={(e) => updateRow(row.id, { token: e.target.value as Address })}
              className="w-full rounded-md border border-zinc-200 px-2.5 py-1.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-300"
            >
              <option value="">Select token</option>
              {tokens.map((t) => (
                <option key={t.address} value={t.address}>
                  {t.symbol}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Recipient (0x...)"
              value={row.recipient}
              onChange={(e) => updateRow(row.id, { recipient: e.target.value })}
              className="w-full rounded-md border border-zinc-200 px-2.5 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-300"
            />

            <input
              type="text"
              placeholder="Amount"
              value={row.amount}
              onChange={(e) => {
                const val = e.target.value;
                if (val === "" || /^\d*\.?\d*$/.test(val))
                  updateRow(row.id, { amount: val });
              }}
              className="w-full rounded-md border border-zinc-200 px-2.5 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-300"
            />

            <input
              type="text"
              placeholder="Memo (optional)"
              value={row.memo}
              onChange={(e) => updateRow(row.id, { memo: e.target.value })}
              maxLength={31}
              className="w-full rounded-md border border-zinc-200 px-2.5 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-300"
            />

            {/* Per-row result indicator */}
            {results.find((r) => r.index === i) && (
              <div
                className={`text-xs rounded px-2 py-1 ${
                  results.find((r) => r.index === i)!.status === "success"
                    ? "bg-green-50 text-green-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {results.find((r) => r.index === i)!.status === "success" ? (
                  <a
                    href={`https://explore.tempo.xyz/tx/${results.find((r) => r.index === i)!.hash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    Sent
                  </a>
                ) : (
                  results.find((r) => r.index === i)!.error
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={addRow}
        className="w-full rounded-lg border border-dashed border-zinc-300 py-2 text-sm text-zinc-400 hover:text-zinc-600 hover:border-zinc-400 transition-colors"
      >
        + Add another transfer
      </button>

      <button
        onClick={handleSend}
        disabled={status === "pending"}
        className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 transition-colors"
      >
        {status === "pending"
          ? mode === "batch"
            ? "Confirm batch on your device..."
            : `Signing transfer ${(signingIndex ?? 0) + 1} of ${rows.length}...`
          : mode === "batch"
            ? `Send ${rows.length} transfers as batch`
            : `Send ${rows.length} transfers in parallel`}
      </button>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
      )}

      {status === "done" && results.length > 0 && (
        <div className="rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600">
          {results.filter((r) => r.status === "success").length}/{results.length} transfers
          sent successfully
        </div>
      )}
    </div>
  );
}
