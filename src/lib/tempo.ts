import { createPublicClient, createWalletClient, http, type Address } from "viem";
import { tempoModerato } from "viem/chains";
import { Account, Abis, Addresses, WebAuthnP256, tempoActions } from "viem/tempo";

export { Account, Abis, Addresses, WebAuthnP256 };

export function buildChain(feeToken: Address) {
  return { ...tempoModerato, feeToken } as typeof tempoModerato;
}

export const publicClient = createPublicClient({
  chain: tempoModerato,
  transport: http(),
}).extend(tempoActions());

export function createTempoWalletClient(
  account: ReturnType<typeof Account.fromWebAuthnP256>,
  feeToken: Address,
) {
  return createWalletClient({
    account,
    chain: buildChain(feeToken),
    transport: http(),
  });
}

export const DEFAULT_TOKENS: { name: string; symbol: string; address: Address }[] = [
  { name: "pathUSD", symbol: "pUSD", address: "0x20c0000000000000000000000000000000000000" },
  { name: "AlphaUSD", symbol: "aUSD", address: "0x20c0000000000000000000000000000000000001" },
  { name: "BetaUSD", symbol: "bUSD", address: "0x20c0000000000000000000000000000000000002" },
  { name: "ThetaUSD", symbol: "tUSD", address: "0x20c0000000000000000000000000000000000003" },
];

export const TIP20_ABI = Abis.tip20;
