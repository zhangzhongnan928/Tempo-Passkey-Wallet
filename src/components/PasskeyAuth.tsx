"use client";

import { useState, useEffect } from "react";
import { Account, WebAuthnP256 } from "@/lib/tempo";
import {
  storeCredential,
  getStoredCredentials,
  getPublicKeyForCredential,
  type StoredCredential,
} from "@/lib/credential-store";
import type { Hex } from "viem";

interface Props {
  onAuthenticated: (account: ReturnType<typeof Account.fromWebAuthnP256>) => void;
}

export default function PasskeyAuth({ onAuthenticated }: Props) {
  const [status, setStatus] = useState<"idle" | "pending" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSignUp() {
    setStatus("pending");
    setError(null);
    try {
      const label = `Tempo Wallet ${Date.now().toString(36)}`;
      const credential = await WebAuthnP256.createCredential({ label });

      storeCredential({
        id: credential.id,
        publicKey: credential.publicKey as Hex,
        label,
        createdAt: Date.now(),
      });

      const account = Account.fromWebAuthnP256({
        id: credential.id,
        publicKey: credential.publicKey as Hex,
      });

      onAuthenticated(account);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create passkey");
      setStatus("error");
    }
  }

  async function handleSignIn() {
    setStatus("pending");
    setError(null);
    try {
      const credential = await WebAuthnP256.getCredential({
        async getPublicKey(raw: { id: string }) {
          const pk = getPublicKeyForCredential(raw.id);
          if (!pk) throw new Error("Unknown credential. Please sign up first.");
          return pk;
        },
      });

      const account = Account.fromWebAuthnP256({
        id: credential.id,
        publicKey: credential.publicKey as Hex,
      });

      onAuthenticated(account);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in");
      setStatus("error");
    }
  }

  if (status === "pending") {
    return (
      <div className="flex flex-col items-center gap-4 p-8">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-800" />
        <p className="text-zinc-500">Check your device for the passkey prompt...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 p-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-zinc-900">Tempo Wallet</h1>
        <p className="mt-2 text-zinc-500">Sign in with a passkey or create a new account</p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleSignUp}
          className="rounded-lg bg-zinc-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 transition-colors"
        >
          Sign up
        </button>
        <button
          onClick={handleSignIn}
          className="rounded-lg border border-zinc-300 px-6 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
        >
          Sign in
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg">{error}</p>
      )}

      <StoredCredentialsList />
    </div>
  );
}

function StoredCredentialsList() {
  const [credentials, setCredentials] = useState<StoredCredential[]>([]);

  useEffect(() => {
    setCredentials(getStoredCredentials());
  }, []);

  if (credentials.length === 0) return null;

  return (
    <div className="w-full max-w-sm mt-4">
      <p className="text-xs text-zinc-400 mb-2">Saved passkeys:</p>
      {credentials.map((c: StoredCredential) => (
        <div key={c.id} className="text-xs text-zinc-500 truncate">
          {c.label} - {c.id.slice(0, 12)}...
        </div>
      ))}
    </div>
  );
}
