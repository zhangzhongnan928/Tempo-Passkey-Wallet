import type { Address } from "viem";

const FEE_TOKEN_KEY = "tempo-wallet-fee-token";
export const DEFAULT_FEE_TOKEN: Address = "0x20c0000000000000000000000000000000000001";

export function getStoredFeeToken(): Address {
  if (typeof window === "undefined") return DEFAULT_FEE_TOKEN;
  return (localStorage.getItem(FEE_TOKEN_KEY) as Address) || DEFAULT_FEE_TOKEN;
}

export function setStoredFeeToken(address: Address) {
  localStorage.setItem(FEE_TOKEN_KEY, address);
}
