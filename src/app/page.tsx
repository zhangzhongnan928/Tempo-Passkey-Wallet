"use client";

import { useState } from "react";
import { Account } from "@/lib/tempo";
import PasskeyAuth from "@/components/PasskeyAuth";
import Wallet from "@/components/Wallet";

export default function Home() {
  const [account, setAccount] = useState<ReturnType<
    typeof Account.fromWebAuthnP256
  > | null>(null);

  if (!account) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <PasskeyAuth onAuthenticated={setAccount} />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-start justify-center p-4 pt-16">
      <Wallet account={account} onSignOut={() => setAccount(null)} />
    </main>
  );
}
