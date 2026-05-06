"use client";

import { useState, useCallback, useRef } from "react";
import { ARC_TESTNET, type TokenSymbol } from "@/lib/arc-config";
import type { EIP1193Provider } from "viem";

declare global {
  interface Window {
    __circleApiProxyInstalled?: boolean;
  }
}

// Swap flow response types.
export interface SwapEstimate {
  estimatedOutput: { token: string; amount: string };
  stopLimit: { token: string; amount: string };
  fees: Array<{ token: string; amount: string | null; type: string }>;
}

export interface SwapResultData {
  txHash: string;
  tokenIn: string;
  tokenOut: string;
  amountIn: string;
  fromAddress: string;
  toAddress: string;
  explorerUrl: string;
}

interface SwapState {
  isSwapping: boolean;
  txHash: string | null;
  error: string | null;
  status: "idle" | "swapping" | "success" | "error";
  result: SwapResultData | null;
}

interface SwapApiResult {
  success: boolean;
  txHash?: string;
  error?: string;
  result?: SwapResultData;
}

const SLIPPAGE_BPS = 300;
const KIT_KEY = process.env.NEXT_PUBLIC_KIT_KEY ?? process.env.NEXT_PUBLIC_CIRCLE_KIT_KEY;
const CIRCLE_API_ORIGIN = "https://api.circle.com";
const CIRCLE_API_PATH_PREFIX = "/v1/stablecoinKits/";

function validateSwapInput(fromToken: TokenSymbol, toToken: TokenSymbol, amount: string) {
  if (fromToken === toToken) {
    return "Select different tokens.";
  }

  if (!amount || parseFloat(amount) <= 0) {
    return "Invalid amount.";
  }

  return null;
}

function installCircleApiProxy() {
  if (typeof window === "undefined" || window.__circleApiProxyInstalled) {
    return;
  }

  const originalFetch = window.fetch.bind(window);

  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const requestUrl =
      typeof input === "string" || input instanceof URL
        ? input.toString()
        : input.url;

    try {
      const url = new URL(requestUrl);
      if (url.origin === CIRCLE_API_ORIGIN && url.pathname.startsWith(CIRCLE_API_PATH_PREFIX)) {
        const proxiedUrl = `/api/circle-proxy?path=${encodeURIComponent(
          `${url.pathname}${url.search}`
        )}`;
        return originalFetch(proxiedUrl, init);
      }
    } catch {
      // Non-URL fetch input; let the browser handle it normally.
    }

    return originalFetch(input, init);
  };

  window.__circleApiProxyInstalled = true;
}

async function createBrowserSwapContext() {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("Browser wallet not found.");
  }

  if (!KIT_KEY) {
    throw new Error(
      "NEXT_PUBLIC_KIT_KEY is not configured. Create a Kit Key in Circle Console and add it to .env.local."
    );
  }

  installCircleApiProxy();

  const [{ AppKit }, { createViemAdapterFromProvider }] = await Promise.all([
    import("@circle-fin/app-kit"),
    import("@circle-fin/adapter-viem-v2"),
  ]);

  const adapter = await createViemAdapterFromProvider({
    provider: window.ethereum as EIP1193Provider,
  });

  return {
    kit: new AppKit(),
    adapter,
    kitKey: KIT_KEY,
  };
}

export function useSwap() {
  const [state, setState] = useState<SwapState>({
    isSwapping: false,
    txHash: null,
    error: null,
    status: "idle",
    result: null,
  });

  const [estimate, setEstimate] = useState<SwapEstimate | null>(null);
  const [estimateError, setEstimateError] = useState<string | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const estimateDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch a debounced quote with the connected wallet.
  const fetchEstimate = useCallback(
    (fromToken: TokenSymbol, toToken: TokenSymbol, amount: string) => {
      if (estimateDebounceRef.current) {
        clearTimeout(estimateDebounceRef.current);
      }

      if (validateSwapInput(fromToken, toToken, amount)) {
        setEstimate(null);
        setEstimateError(null);
        return;
      }

      setEstimate(null);
      setEstimateError(null);

      estimateDebounceRef.current = setTimeout(async () => {
        setIsEstimating(true);
        try {
          const { kit, adapter, kitKey } = await createBrowserSwapContext();
          const data = await kit.estimateSwap({
            from: { adapter, chain: "Arc_Testnet" },
            tokenIn: fromToken,
            tokenOut: toToken,
            amountIn: amount,
            config: {
              slippageBps: SLIPPAGE_BPS,
              kitKey,
            },
          });

          setEstimate({
            estimatedOutput: data.estimatedOutput,
            stopLimit: data.stopLimit,
            fees: Array.isArray(data.fees) ? data.fees : [],
          });
        } catch (err) {
          console.error("[use-swap] Estimate request failed:", err);
          setEstimate(null);
          const message = err instanceof Error ? err.message : "Failed to calculate the swap route.";
          setEstimateError(
            message.includes("No route available") || message.includes("Route or resource not found")
              ? "No route available for this pair/amount on Arc Testnet."
              : message
          );
        } finally {
          setIsEstimating(false);
        }
      }, 600);
    },
    []
  );

  // Execute the swap with the connected wallet signature.
  const executeSwap = useCallback(
    async (
      fromToken: TokenSymbol,
      toToken: TokenSymbol,
      amount: string,
      walletAddress: string,
      onSuccess?: () => void
    ): Promise<SwapApiResult> => {
      const validationError = validateSwapInput(fromToken, toToken, amount);
      if (validationError) {
        return { success: false, error: validationError };
      }

      if (!walletAddress) {
        return { success: false, error: "Wallet not connected" };
      }

      setState({
        isSwapping: true,
        txHash: null,
        error: null,
        status: "swapping",
        result: null,
      });

      try {
        const { kit, adapter, kitKey } = await createBrowserSwapContext();
        const data = await kit.swap({
          from: { adapter, chain: "Arc_Testnet" },
          tokenIn: fromToken,
          tokenOut: toToken,
          amountIn: amount,
          config: {
            slippageBps: SLIPPAGE_BPS,
            allowanceStrategy: "permit",
            kitKey,
          },
        });

        const result: SwapResultData = {
          txHash: data.txHash,
          tokenIn: data.tokenIn,
          tokenOut: data.tokenOut,
          amountIn: data.amountIn,
          fromAddress: data.fromAddress,
          toAddress: data.toAddress,
          explorerUrl: data.explorerUrl ?? `${ARC_TESTNET.explorer}/tx/${data.txHash}`,
        };

        setState({
          isSwapping: false,
          txHash: result.txHash,
          error: null,
          status: "success",
          result,
        });

        onSuccess?.();
        return { success: true, txHash: result.txHash, result };
      } catch (error: unknown) {
        const errorMessage =
          error instanceof Error ? error.message : "Unexpected error while executing the swap";

        console.error("[use-swap] Error:", errorMessage);

        setState({
          isSwapping: false,
          txHash: null,
          error: errorMessage,
          status: "error",
          result: null,
        });

        return { success: false, error: errorMessage };
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Reset state.
  const reset = useCallback(() => {
    setState({
      isSwapping: false,
      txHash: null,
      error: null,
      status: "idle",
      result: null,
    });
    setEstimate(null);
    setEstimateError(null);
  }, []);

  // Build explorer link.
  const getExplorerLink = useCallback((txHash: string): string => {
    return `${ARC_TESTNET.explorer}/tx/${txHash}`;
  }, []);

  return {
    ...state,
    estimate,
    estimateError,
    isEstimating,
    executeSwap,
    fetchEstimate,
    reset,
    getExplorerLink,
  };
}
