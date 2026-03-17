import type { Hex } from "viem";

const CREDENTIALS_KEY = "tempo-wallet-credentials";
const ACTIVE_KEY = "tempo-wallet-active-credential";

export interface StoredCredential {
  id: string;
  publicKey: Hex;
  label: string;
  createdAt: number;
}

export function getStoredCredentials(): StoredCredential[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(CREDENTIALS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export function storeCredential(credential: StoredCredential) {
  const existing = getStoredCredentials();
  const updated = [...existing.filter((c) => c.id !== credential.id), credential];
  localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(updated));
  setActiveCredentialId(credential.id);
}

export function getActiveCredentialId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACTIVE_KEY);
}

export function setActiveCredentialId(id: string) {
  localStorage.setItem(ACTIVE_KEY, id);
}

export function getPublicKeyForCredential(credentialId: string): Hex | null {
  const credentials = getStoredCredentials();
  const found = credentials.find((c) => c.id === credentialId);
  return found?.publicKey ?? null;
}

export function clearAllCredentials() {
  localStorage.removeItem(CREDENTIALS_KEY);
  localStorage.removeItem(ACTIVE_KEY);
}
