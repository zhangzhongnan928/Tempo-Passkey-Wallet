import type { Address } from "viem";

const TOKENS_KEY = "tempo-wallet-tokens";

export interface StoredToken {
  address: Address;
  name: string;
  symbol: string;
  decimals: number;
}

export function getStoredTokens(): StoredToken[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(TOKENS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export function storeToken(token: StoredToken) {
  const existing = getStoredTokens();
  if (existing.some((t) => t.address.toLowerCase() === token.address.toLowerCase())) return;
  localStorage.setItem(TOKENS_KEY, JSON.stringify([...existing, token]));
}

export function removeToken(address: Address) {
  const existing = getStoredTokens();
  const filtered = existing.filter(
    (t) => t.address.toLowerCase() !== address.toLowerCase()
  );
  localStorage.setItem(TOKENS_KEY, JSON.stringify(filtered));
}
