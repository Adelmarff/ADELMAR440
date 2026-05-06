"use client";

import { useState, useEffect, useCallback } from "react";
import { BrowserProvider, formatUnits, Contract } from "ethers";
import { 
  ARC_TESTNET, 
  TOKENS, 
  ERC20_ABI, 
  switchToArcNetwork,
  type TokenSymbol 
} from "@/lib/arc-config";

// Types
interface WalletState {
  address: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  isCorrectNetwork: boolean;
  chainId: number | null;
  error: string | null;
}

interface TokenBalances {
  USDC: string;
  EURC: string;
}

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on: (event: string, callback: (...args: unknown[]) => void) => void;
      removeListener: (event: string, callback: (...args: unknown[]) => void) => void;
      isMetaMask?: boolean;
    };
  }
}

export function useWallet() {
  const [state, setState] = useState<WalletState>({
    address: null,
    isConnected: false,
    isConnecting: false,
    isCorrectNetwork: false,
    chainId: null,
    error: null,
  });

  const [balances, setBalances] = useState<TokenBalances>({
    USDC: "0",
    EURC: "0",
  });

  const [isLoadingBalances, setIsLoadingBalances] = useState(false);

  // Check if on correct network
  const checkNetwork = useCallback(async () => {
    if (!window.ethereum) return false;
    
    try {
      const chainIdHex = await window.ethereum.request({ method: "eth_chainId" }) as string;
      const chainId = parseInt(chainIdHex, 16);
      const isCorrect = chainId === ARC_TESTNET.chainId;
      
      setState(prev => ({ 
        ...prev, 
        chainId, 
        isCorrectNetwork: isCorrect 
      }));
      
      return isCorrect;
    } catch {
      return false;
    }
  }, []);

  // Fetch token balances
  const fetchBalances = useCallback(async (address: string) => {
    if (!window.ethereum || !address) return;

    setIsLoadingBalances(true);
    
    try {
      const provider = new BrowserProvider(window.ethereum);
      
      // Fetch USDC balance
      const usdcContract = new Contract(TOKENS.USDC.address, ERC20_ABI, provider);
      const usdcBalance = await usdcContract.balanceOf(address);
      const formattedUsdc = formatUnits(usdcBalance, TOKENS.USDC.decimals);

      // Fetch EURC balance
      const eurcContract = new Contract(TOKENS.EURC.address, ERC20_ABI, provider);
      const eurcBalance = await eurcContract.balanceOf(address);
      const formattedEurc = formatUnits(eurcBalance, TOKENS.EURC.decimals);

      setBalances({
        USDC: formattedUsdc,
        EURC: formattedEurc,
      });
    } catch (error) {
      console.error("Error fetching balances:", error);
    } finally {
      setIsLoadingBalances(false);
    }
  }, []);

  // Connect wallet
  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setState(prev => ({ 
        ...prev, 
        error: "MetaMask not found. Please install the extension." 
      }));
      return;
    }

    setState(prev => ({ ...prev, isConnecting: true, error: null }));

    try {
      // Request connection
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      }) as string[];

      if (accounts.length === 0) {
        throw new Error("No account found");
      }

      const address = accounts[0];

      // Check and switch to Arc network if needed
      const isCorrect = await checkNetwork();
      
      if (!isCorrect) {
        const switched = await switchToArcNetwork();
        if (!switched) {
          throw new Error("Could not connect to Arc Testnet");
        }
      }

      setState(prev => ({
        ...prev,
        address,
        isConnected: true,
        isConnecting: false,
        isCorrectNetwork: true,
        error: null,
      }));

      // Fetch balances
      await fetchBalances(address);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Error connecting wallet";
      setState(prev => ({
        ...prev,
        isConnecting: false,
        error: errorMessage,
      }));
    }
  }, [checkNetwork, fetchBalances]);

  // Disconnect wallet
  const disconnect = useCallback(() => {
    setState({
      address: null,
      isConnected: false,
      isConnecting: false,
      isCorrectNetwork: false,
      chainId: null,
      error: null,
    });
    setBalances({ USDC: "0", EURC: "0" });
  }, []);

  // Refresh balances
  const refreshBalances = useCallback(async () => {
    if (state.address) {
      await fetchBalances(state.address);
    }
  }, [state.address, fetchBalances]);

  // Get balance for a specific token
  const getBalance = useCallback((token: TokenSymbol): string => {
    return balances[token];
  }, [balances]);

  // Check for existing connection on mount
  useEffect(() => {
    const checkConnection = async () => {
      if (!window.ethereum) return;

      try {
        const accounts = await window.ethereum.request({
          method: "eth_accounts",
        }) as string[];

        if (accounts.length > 0) {
          const address = accounts[0];
          const isCorrect = await checkNetwork();

          setState(prev => ({
            ...prev,
            address,
            isConnected: true,
            isCorrectNetwork: isCorrect,
          }));

          if (isCorrect) {
            await fetchBalances(address);
          }
        }
      } catch (error) {
        console.error("Error checking connection:", error);
      }
    };

    checkConnection();
  }, [checkNetwork, fetchBalances]);

  // Wallet event listeners
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const accountsArray = accounts as string[];
      if (accountsArray.length === 0) {
        disconnect();
      } else {
        const newAddress = accountsArray[0];
        setState(prev => ({ ...prev, address: newAddress }));
        fetchBalances(newAddress);
      }
    };

    const handleChainChanged = () => {
      // Reload page to ensure clean state
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum?.removeListener("chainChanged", handleChainChanged);
    };
  }, [disconnect, fetchBalances]);

  return {
    ...state,
    balances,
    isLoadingBalances,
    connect,
    disconnect,
    refreshBalances,
    getBalance,
    switchNetwork: switchToArcNetwork,
  };
}
