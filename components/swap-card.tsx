"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowDownUp,
  ArrowRight,
  Fuel,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Wallet,
} from "lucide-react";
import { TOKENS, ARC_TESTNET, type TokenSymbol } from "@/lib/arc-config";
import { useSwap } from "@/hooks/use-swap";

interface SwapCardProps {
  isConnected: boolean;
  walletAddress: string | null;
  balances: { USDC: string; EURC: string };
  onConnect: () => void;
  onSwapSuccess: () => void;
}

function formatVisibleAmount(value: string | undefined, fallbackValue?: string): string {
  if (!value) return "";

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return value;
  }

  if (numericValue === 0 && fallbackValue && Number(fallbackValue) > 0) {
    const fallback = Number(fallbackValue);
    return `~${fallback.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    })}`;
  }

  if (numericValue > 0 && numericValue < 0.000001) {
    return "<0.000001";
  }

  return numericValue.toLocaleString("en-US", {
    minimumFractionDigits: numericValue >= 1 ? 2 : 0,
    maximumFractionDigits: 6,
  });
}

export function SwapCard({
  isConnected,
  walletAddress,
  balances,
  onConnect,
  onSwapSuccess,
}: SwapCardProps) {
  const [fromToken, setFromToken] = useState<TokenSymbol>("USDC");
  const [toToken, setToToken] = useState<TokenSymbol>("EURC");
  const [inputAmount, setInputAmount] = useState("");

  const {
    isSwapping,
    status,
    error,
    result,
    estimate,
    estimateError,
    isEstimating,
    executeSwap,
    fetchEstimate,
    reset,
  } = useSwap();

  // Fetch a debounced estimate when inputs change.
  useEffect(() => {
    if (inputAmount && parseFloat(inputAmount) > 0 && isConnected) {
      fetchEstimate(fromToken, toToken, inputAmount);
    }
  }, [inputAmount, fromToken, toToken, isConnected, fetchEstimate]);

  // Keep success/error visible until the user changes inputs.
  useEffect(() => {
    if (status === "success" || status === "error") {
      // Intentionally left visible.
    }
  }, [status]);

  // Flip token direction.
  const handleSwapDirection = useCallback(() => {
    setFromToken(toToken);
    setToToken(fromToken);
    setInputAmount("");
    reset();
  }, [fromToken, toToken, reset]);

  // Use the full available balance.
  const handleMax = useCallback(() => {
    const balance = balances[fromToken];
    setInputAmount(balance);
  }, [balances, fromToken]);

  // Execute the swap.
  const handleSwap = async () => {
    if (!inputAmount || parseFloat(inputAmount) <= 0) return;
    if (!walletAddress) return;

    await executeSwap(fromToken, toToken, inputAmount, walletAddress, () => {
      setInputAmount("");
      onSwapSuccess();
    });
  };

  // Reset when the input token changes.
  const handleFromTokenChange = (value: TokenSymbol) => {
    setFromToken(value);
    reset();
    setInputAmount("");
  };

  const handleToTokenChange = (value: TokenSymbol) => {
    setToToken(value);
    reset();
  };

  // Check available balance.
  const balance = parseFloat(balances[fromToken]) || 0;
  const amount = parseFloat(inputAmount) || 0;
  const insufficientBalance = amount > balance;

  // Main button state.
  const getButtonState = () => {
    if (!isConnected) {
      return { text: "Connect wallet", disabled: false, action: onConnect };
    }
    if (status === "success") {
      return { text: "New swap", disabled: false, action: () => { reset(); setInputAmount(""); } };
    }
    if (!inputAmount || parseFloat(inputAmount) <= 0) {
      return { text: "Enter an amount", disabled: true, action: handleSwap };
    }
    if (insufficientBalance) {
      return { text: `Insufficient ${fromToken} balance`, disabled: true, action: handleSwap };
    }
    if (!estimate && !isEstimating) {
      return { text: estimateError ? "Route unavailable" : "Waiting for quote", disabled: true, action: handleSwap };
    }
    if (isSwapping) {
      return { text: "Processing...", disabled: true, action: handleSwap };
    }
    return { text: "Execute Swap", disabled: false, action: handleSwap };
  };

  const buttonState = getButtonState();
  const estimatedOutputAmount = formatVisibleAmount(
    estimate?.estimatedOutput?.amount,
    inputAmount
  );
  const outputPreviewAmount = estimateError
    ? "No route"
    : estimatedOutputAmount || (inputAmount && parseFloat(inputAmount) > 0
      ? `~${formatVisibleAmount(inputAmount)}`
      : "");
  const estimatedOutputDetail = formatVisibleAmount(estimate?.estimatedOutput?.amount, inputAmount);
  const stopLimitDetail = formatVisibleAmount(estimate?.stopLimit?.amount);

  return (
    <Card className="bg-card border-border w-full max-w-md mx-auto">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-bold text-foreground flex items-center gap-2">
            <ArrowDownUp className="h-5 w-5 text-primary" />
            Token Swap
          </CardTitle>
          <Badge variant="secondary" className="text-xs gap-1 font-normal">
            <Wallet className="h-3 w-3" />
            Arc Testnet
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Success result */}
        {status === "success" && result && (
          <div className="rounded-lg bg-primary/10 border border-primary/20 p-4 space-y-3">
            <div className="flex items-center gap-2 text-primary">
              <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
              <span className="font-semibold text-sm">Swap completed successfully!</span>
            </div>
            <div className="space-y-1 text-sm text-muted-foreground">
              <div className="flex justify-between">
                <span>Pair</span>
                <span className="text-foreground font-medium">
                  {result.tokenIn} → {result.tokenOut}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Amount sent</span>
                <span className="text-foreground font-mono">{result.amountIn}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Tx Hash</span>
                <a
                  href={result.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-mono text-xs flex items-center gap-1"
                >
                  {result.txHash.slice(0, 10)}...{result.txHash.slice(-6)}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Source token */}
        {status !== "success" && (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm text-muted-foreground">From</Label>
                {isConnected && (
                  <button
                    onClick={handleMax}
                    className="text-xs text-primary hover:text-primary/80 transition-colors"
                  >
                    Balance: {parseFloat(balances[fromToken]).toFixed(2)} {fromToken}
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={inputAmount}
                    onChange={(e) => {
                      setInputAmount(e.target.value);
                      if (status === "error") reset();
                    }}
                    className="bg-input border-border text-foreground text-lg font-mono pr-16 h-14 min-h-[56px]"
                    disabled={!isConnected}
                    min="0"
                    step="0.01"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleMax}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-primary hover:text-primary/80 h-8"
                    disabled={!isConnected}
                  >
                    MAX
                  </Button>
                </div>

                <Select
                  value={fromToken}
                  onValueChange={(value: TokenSymbol) => handleFromTokenChange(value)}
                  disabled={!isConnected}
                >
                  <SelectTrigger className="w-[120px] bg-secondary border-border h-14">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {(Object.keys(TOKENS) as TokenSymbol[]).map((symbol) => (
                      <SelectItem key={symbol} value={symbol} disabled={symbol === toToken}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                            style={{ backgroundColor: TOKENS[symbol].color }}
                          >
                            {symbol.charAt(0)}
                          </div>
                          {symbol}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Direction toggle */}
            <div className="flex justify-center -my-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSwapDirection}
                className="rounded-full bg-secondary hover:bg-secondary/80 border border-border h-10 w-10"
                disabled={!isConnected}
              >
                <ArrowDownUp className="h-4 w-4 text-primary" />
                <span className="sr-only">Reverse swap direction</span>
              </Button>
            </div>

            {/* Destination token */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm text-muted-foreground">To</Label>
                {isConnected && (
                  <span className="text-xs text-muted-foreground">
                    Balance: {parseFloat(balances[toToken]).toFixed(2)} {toToken}
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type="text"
                    placeholder="0.00"
                    value={outputPreviewAmount}
                    readOnly
                    className="bg-input/50 border-border text-foreground text-lg font-mono h-14 min-h-[56px]"
                  />
                  {isEstimating && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <Spinner className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                </div>

                <Select
                  value={toToken}
                  onValueChange={(value: TokenSymbol) => handleToTokenChange(value)}
                  disabled={!isConnected}
                >
                  <SelectTrigger className="w-[120px] bg-secondary border-border h-14">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {(Object.keys(TOKENS) as TokenSymbol[]).map((symbol) => (
                      <SelectItem key={symbol} value={symbol} disabled={symbol === fromToken}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                            style={{ backgroundColor: TOKENS[symbol].color }}
                          >
                            {symbol.charAt(0)}
                          </div>
                          {symbol}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Estimate details */}
            {isConnected && estimate && inputAmount && parseFloat(inputAmount) > 0 && (
              <div className="rounded-lg bg-secondary/30 p-3 space-y-2 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <ArrowRight className="h-3 w-3" />
                    Estimated output
                  </span>
                  <span className="text-foreground font-medium">
                    {estimatedOutputDetail} {estimate.estimatedOutput.token}
                  </span>
                </div>

                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <ArrowRight className="h-3 w-3" />
                    Minimum received (3% slippage)
                  </span>
                  <span className="text-foreground">
                    {stopLimitDetail} {estimate.stopLimit.token}
                  </span>
                </div>

                {estimate.fees.length > 0 && (
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Fuel className="h-3 w-3" />
                      Estimated fees
                    </span>
                    <span className="text-foreground">
                      {estimate.fees
                        .filter((f) => f.amount)
                        .map((f) => `${f.amount} ${f.token}`)
                        .join(" + ") || "—"}
                    </span>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Error */}
        {error && status === "error" && (
          <div className="flex items-start gap-2 text-destructive text-sm p-3 rounded-lg bg-destructive/10">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {estimateError && status !== "error" && (
          <div className="flex items-start gap-2 text-destructive text-sm p-3 rounded-lg bg-destructive/10">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>{estimateError}</span>
          </div>
        )}

        {/* Explorer link after success */}
        {status === "success" && result && (
          <a
            href={result.explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            View on Arc Explorer
          </a>
        )}

        {/* Main button */}
        <Button
          onClick={buttonState.action}
          disabled={buttonState.disabled}
          className="w-full h-14 min-h-[56px] text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
        >
          {isSwapping ? (
            <>
              <Spinner className="mr-2 h-5 w-5" />
              Processing swap...
            </>
          ) : (
            buttonState.text
          )}
        </Button>

        {/* Explorer link */}
        {isConnected && (
          <p className="text-center text-xs text-muted-foreground">
            Network:{" "}
            <a
              href={ARC_TESTNET.explorer}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Arc Testnet
            </a>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
