"use client";

import { useState } from "react";
import { toast } from "sonner";
import { MessageCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ARC_TESTNET } from "@/lib/arc-config";

interface GmButtonProps {
  isConnected: boolean;
  walletAddress: string | null;
  onConnect: () => void;
  onSuccess: () => void;
}

function getErrorMessage(error: unknown) {
  const err = error as {
    code?: number;
    message?: string;
    shortMessage?: string;
    error?: { message?: string };
    info?: { error?: { message?: string } };
  };

  if (err?.code === 4001) {
    return "Transaction rejected in your wallet.";
  }

  return (
    err?.shortMessage ??
    err?.info?.error?.message ??
    err?.error?.message ??
    err?.message ??
    "Could not send GM."
  );
}

function GmSuccessToast({ txHash }: { txHash: string }) {
  const explorerUrl = `${ARC_TESTNET.explorer}/tx/${txHash}`;

  return (
    <div className="flex flex-col gap-2">
      <div className="font-medium">GM sent on Arc Testnet</div>
      <div className="text-sm text-muted-foreground">
        Gas paid in USDC. Tx:{" "}
        <span className="font-mono">
          {txHash.slice(0, 10)}...{txHash.slice(-6)}
        </span>
      </div>
      <a
        href={explorerUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-sm text-primary hover:underline"
      >
        <ExternalLink className="h-4 w-4" />
        View on explorer
      </a>
    </div>
  );
}

export function GmButton({ isConnected, walletAddress, onConnect, onSuccess }: GmButtonProps) {
  const [isSending, setIsSending] = useState(false);

  const handleGm = async () => {
    if (!isConnected) {
      onConnect();
      return;
    }

    if (!walletAddress || !window.ethereum) {
      toast.error("Wallet not connected.");
      return;
    }

    setIsSending(true);
    const toastId = toast.loading("Confirm GM in your wallet...");

    try {
      const txHash = (await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [
          {
            from: walletAddress,
            to: walletAddress,
            value: "0x0",
          },
        ],
      })) as string;

      toast.loading("GM sent. Waiting for confirmation...", { id: toastId });

      const receipt = await waitForTransactionReceipt(txHash);

      if (!receipt || receipt.status !== "0x1") {
        throw new Error("The transaction was reverted.");
      }

      toast.dismiss(toastId);
      toast(<GmSuccessToast txHash={txHash} />, { duration: 10000 });
      onSuccess();
    } catch (error) {
      toast.error(getErrorMessage(error), { id: toastId });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Button
      onClick={handleGm}
      disabled={isSending}
      variant="outline"
      className="w-full h-14 min-h-[56px] justify-center gap-3 border-primary/60 bg-primary/15 text-primary text-lg font-bold hover:bg-primary hover:text-primary-foreground"
    >
      <MessageCircle className="h-5 w-5" />
      {isSending ? "Sending GM..." : "GM"}
    </Button>
  );
}

async function waitForTransactionReceipt(txHash: string) {
  if (!window.ethereum) return null;

  for (let attempt = 0; attempt < 60; attempt += 1) {
    const receipt = (await window.ethereum.request({
      method: "eth_getTransactionReceipt",
      params: [txHash],
    })) as { status?: string } | null;

    if (receipt) return receipt;

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  throw new Error("Timed out while waiting for transaction confirmation.");
}
