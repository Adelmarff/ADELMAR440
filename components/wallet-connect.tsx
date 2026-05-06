"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { Wallet, LogOut, ExternalLink, Copy, Check } from "lucide-react";
import { useState } from "react";
import { ARC_TESTNET } from "@/lib/arc-config";

interface WalletConnectProps {
  address: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  isCorrectNetwork: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  onSwitchNetwork: () => Promise<boolean>;
}

export function WalletConnect({
  address,
  isConnected,
  isConnecting,
  isCorrectNetwork,
  onConnect,
  onDisconnect,
  onSwitchNetwork,
}: WalletConnectProps) {
  const [copied, setCopied] = useState(false);

  // Format address for display
  const formatAddress = (addr: string): string => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  // Copy address to clipboard
  const copyAddress = async () => {
    if (!address) return;
    
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Open explorer with address
  const openExplorer = () => {
    if (!address) return;
    window.open(`${ARC_TESTNET.explorer}/address/${address}`, "_blank");
  };

  // If not connected, show connect button
  if (!isConnected) {
    return (
      <Button
        onClick={onConnect}
        disabled={isConnecting}
        className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium px-6 min-h-[44px]"
      >
        {isConnecting ? (
          <>
            <Spinner className="mr-2 h-4 w-4" />
            Connecting...
          </>
        ) : (
          <>
            <Wallet className="mr-2 h-4 w-4" />
            Connect Wallet
          </>
        )}
      </Button>
    );
  }

  // If on wrong network, show switch button
  if (!isCorrectNetwork) {
    return (
      <Button
        onClick={onSwitchNetwork}
        variant="destructive"
        className="min-h-[44px]"
      >
        Switch to Arc Testnet
      </Button>
    );
  }

  // Wallet connected - show dropdown with options
  return (
    <div className="flex items-center gap-3">
      <Badge 
        variant="outline" 
        className="bg-success/10 text-success border-success/30 px-3 py-1 text-sm"
      >
        <span className="w-2 h-2 rounded-full bg-success mr-2 animate-pulse" />
        Arc Testnet
      </Badge>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="outline" 
            className="bg-secondary border-border hover:bg-secondary/80 min-h-[44px] px-4"
          >
            <Wallet className="mr-2 h-4 w-4 text-primary" />
            <span className="font-mono">{formatAddress(address!)}</span>
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent 
          align="end" 
          className="w-56 bg-card border-border"
        >
          <DropdownMenuItem 
            onClick={copyAddress}
            className="cursor-pointer"
          >
            {copied ? (
              <Check className="mr-2 h-4 w-4 text-success" />
            ) : (
              <Copy className="mr-2 h-4 w-4" />
            )}
            {copied ? "Copied!" : "Copy Address"}
          </DropdownMenuItem>
          
          <DropdownMenuItem 
            onClick={openExplorer}
            className="cursor-pointer"
          >
            <ExternalLink className="mr-2 h-4 w-4" />
            View on Explorer
          </DropdownMenuItem>
          
          <DropdownMenuSeparator className="bg-border" />
          
          <DropdownMenuItem 
            onClick={onDisconnect}
            className="cursor-pointer text-destructive focus:text-destructive"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
