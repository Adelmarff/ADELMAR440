"use client";

import { WalletConnect } from "@/components/wallet-connect";
import { BalanceDisplay } from "@/components/balance-display";
import { SwapCard } from "@/components/swap-card";
import { GmButton } from "@/components/gm-button";
import { Footer } from "@/components/footer";
import { useWallet } from "@/hooks/use-wallet";
import { Button } from "@/components/ui/button";
import { ExternalLink, Droplets } from "lucide-react";
import { ARC_TESTNET } from "@/lib/arc-config";

export default function Home() {
  const wallet = useWallet();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-lg">A</span>
              </div>
              <div>
                <h1 className="font-bold text-lg text-foreground">Arc Swap</h1>
                <p className="text-xs text-muted-foreground">Testnet DeFi</p>
              </div>
            </div>

            <WalletConnect
              address={wallet.address}
              isConnected={wallet.isConnected}
              isConnecting={wallet.isConnecting}
              isCorrectNetwork={wallet.isCorrectNetwork}
              onConnect={wallet.connect}
              onDisconnect={wallet.disconnect}
              onSwitchNetwork={wallet.switchNetwork}
            />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Hero */}
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3 text-balance">
              Swap tokens on Arc Testnet
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto text-pretty">
              Swap USDC and EURC on Arc Testnet through Circle App Kit.
            </p>
          </div>

          {/* Faucet banner */}
          {wallet.isConnected && wallet.isCorrectNetwork && (
            <div className="mb-6 p-4 rounded-xl bg-secondary/50 border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Droplets className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">Need test tokens?</p>
                  <p className="text-xs text-muted-foreground">
                    Get free USDC and EURC from the Circle faucet
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" asChild className="min-h-[44px]">
                <a href={ARC_TESTNET.faucet} target="_blank" rel="noopener noreferrer">
                  Open Faucet
                  <ExternalLink className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </div>
          )}

          {/* Grid principal */}
          <div className="grid gap-6 md:grid-cols-[1fr_320px]">
            {/* Swap card */}
            <SwapCard
              isConnected={wallet.isConnected && wallet.isCorrectNetwork}
              walletAddress={wallet.address}
              balances={wallet.balances}
              onConnect={wallet.connect}
              onSwapSuccess={wallet.refreshBalances}
            />

            {/* Sidebar */}
            <div className="space-y-6">
              {wallet.isConnected && wallet.isCorrectNetwork && (
                <>
                  <BalanceDisplay
                    balances={wallet.balances}
                    isLoading={wallet.isLoadingBalances}
                    onRefresh={wallet.refreshBalances}
                  />

                  <div className="rounded-xl bg-primary/5 border border-primary/40 p-4 space-y-3 shadow-[0_0_24px_rgba(16,185,129,0.12)]">
                    <div>
                      <h3 className="text-lg font-bold text-foreground">GM Gas</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        Send a zero-value transaction and spend only USDC gas.
                      </p>
                    </div>
                    <GmButton
                      isConnected={wallet.isConnected && wallet.isCorrectNetwork}
                      walletAddress={wallet.address}
                      onConnect={wallet.connect}
                      onSuccess={wallet.refreshBalances}
                    />
                  </div>
                </>
              )}

              {/* Network info */}
              <div className="rounded-xl bg-card border border-border p-4">
                <h3 className="text-sm font-medium text-muted-foreground mb-3">
                  Network Info
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Network</span>
                    <span className="text-foreground font-medium">Arc Testnet</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Chain ID</span>
                    <span className="text-foreground font-mono">{ARC_TESTNET.chainId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Native token</span>
                    <span className="text-foreground">USDC</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border">
                  <a
                    href={ARC_TESTNET.explorer}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    View Explorer
                  </a>
                </div>
              </div>

              {/* Instructions */}
              {!wallet.isConnected && (
                <div className="rounded-xl bg-card border border-border p-4">
                  <h3 className="text-sm font-medium text-muted-foreground mb-3">
                    Getting Started
                  </h3>
                  <ol className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex gap-2">
                      <span className="text-primary font-medium">1.</span>
                      Connect your MetaMask wallet
                    </li>
                    <li className="flex gap-2">
                      <span className="text-primary font-medium">2.</span>
                      Get test tokens from the faucet
                    </li>
                    <li className="flex gap-2">
                      <span className="text-primary font-medium">3.</span>
                      Swap between USDC and EURC
                    </li>
                  </ol>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
