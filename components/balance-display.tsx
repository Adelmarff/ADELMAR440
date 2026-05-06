"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { TOKENS, type TokenSymbol } from "@/lib/arc-config";

interface BalanceDisplayProps {
  balances: {
    USDC: string;
    EURC: string;
  };
  isLoading: boolean;
  onRefresh: () => void;
}

// Token icon component
function TokenIcon({ symbol, size = "md" }: { symbol: TokenSymbol; size?: "sm" | "md" | "lg" }) {
  const sizeClasses = {
    sm: "w-6 h-6 text-xs",
    md: "w-8 h-8 text-sm",
    lg: "w-10 h-10 text-base",
  };

  const token = TOKENS[symbol];
  
  return (
    <div 
      className={`${sizeClasses[size]} rounded-full flex items-center justify-center font-bold text-white`}
      style={{ backgroundColor: token.color }}
    >
      {symbol.charAt(0)}
    </div>
  );
}

// Format balance for display
function formatBalance(value: string): string {
  const num = parseFloat(value);
  if (isNaN(num)) return "0.00";
  
  // Show more decimals for small numbers
  if (num > 0 && num < 0.01) {
    return num.toFixed(6);
  }
  
  // Format with thousand separators
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function BalanceDisplay({ balances, isLoading, onRefresh }: BalanceDisplayProps) {
  const tokens: TokenSymbol[] = ["USDC", "EURC"];

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-muted-foreground">Your Balances</h3>
          <Button
            variant="ghost"
            size="icon"
            onClick={onRefresh}
            disabled={isLoading}
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            <span className="sr-only">Refresh balances</span>
          </Button>
        </div>

        <div className="space-y-3">
          {tokens.map((symbol) => (
            <div 
              key={symbol}
              className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <TokenIcon symbol={symbol} />
                <div>
                  <p className="font-medium text-foreground">{TOKENS[symbol].name}</p>
                  <p className="text-xs text-muted-foreground">{symbol}</p>
                </div>
              </div>

              <div className="text-right">
                {isLoading ? (
                  <Skeleton className="h-6 w-20" />
                ) : (
                  <p className="font-mono font-medium text-foreground">
                    {formatBalance(balances[symbol])}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
