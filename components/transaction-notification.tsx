"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { ExternalLink, CheckCircle2, XCircle, Clock } from "lucide-react";
import { ARC_TESTNET } from "@/lib/arc-config";

interface TransactionToastProps {
  txHash: string;
}

// Internal component for success toast content
function SuccessToast({ txHash }: TransactionToastProps) {
  const explorerUrl = `${ARC_TESTNET.explorer}/tx/${txHash}`;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-5 w-5 text-green-500" />
        <span className="font-medium">Transaction Confirmed!</span>
      </div>
      <p className="text-sm text-muted-foreground font-mono">
        {txHash.slice(0, 10)}...{txHash.slice(-8)}
      </p>
      <a
        href={explorerUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors"
      >
        <ExternalLink className="h-4 w-4" />
        View on Explorer
      </a>
    </div>
  );
}

// Internal component for error toast content
function ErrorToast({ message }: { message: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <XCircle className="h-5 w-5 text-red-500" />
        <span className="font-medium">Transaction Failed</span>
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

// Internal component for pending toast content
function PendingToast({ message }: { message: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Clock className="h-5 w-5 text-yellow-500 animate-pulse" />
        <span className="font-medium">{message}</span>
      </div>
    </div>
  );
}

// Hook to manage transaction notifications
export function useTransactionNotification() {
  // Show pending transaction toast
  const showPending = (message: string = "Waiting for confirmation...") => {
    return toast(<PendingToast message={message} />, {
      duration: Infinity,
      id: "transaction-pending",
    });
  };

  // Show success toast
  const showSuccess = (txHash: string) => {
    toast.dismiss("transaction-pending");
    toast(<SuccessToast txHash={txHash} />, {
      duration: 10000,
    });
  };

  // Show error toast
  const showError = (message: string) => {
    toast.dismiss("transaction-pending");
    toast(<ErrorToast message={message} />, {
      duration: 5000,
    });
  };

  // Dismiss pending toast
  const dismissPending = () => {
    toast.dismiss("transaction-pending");
  };

  return {
    showPending,
    showSuccess,
    showError,
    dismissPending,
  };
}

// Component that watches transaction status changes
interface TransactionWatcherProps {
  status: "idle" | "approving" | "swapping" | "success" | "error";
  txHash: string | null;
  error: string | null;
}

export function TransactionWatcher({ status, txHash, error }: TransactionWatcherProps) {
  const { showPending, showSuccess, showError, dismissPending } = useTransactionNotification();

  useEffect(() => {
    switch (status) {
      case "approving":
        showPending("Approving transaction...");
        break;
      case "swapping":
        showPending("Processing swap...");
        break;
      case "success":
        if (txHash) {
          showSuccess(txHash);
        }
        break;
      case "error":
        if (error) {
          showError(error);
        }
        break;
      case "idle":
        dismissPending();
        break;
    }
  }, [status, txHash, error]);

  return null;
}
