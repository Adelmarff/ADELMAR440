// Configuração da rede Arc Testnet
// Documentação: https://docs.arc.network/integrate/connect-to-arc

export const ARC_TESTNET = {
  chainId: 5042002, // 0x4CEF52 em decimal
  chainIdHex: "0x4CEF52",
  name: "Arc Testnet",
  rpcUrl: "https://rpc.testnet.arc.network",
  wsUrl: "wss://rpc.testnet.arc.network",
  explorer: "https://testnet.arcscan.app",
  currency: {
    name: "USDC",
    symbol: "USDC",
    decimals: 18,
  },
  faucet: "https://faucet.circle.com",
} as const;

// Contratos de tokens na Arc Testnet
export const TOKENS = {
  USDC: {
    address: "0x3600000000000000000000000000000000000000" as `0x${string}`,
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    icon: "U",
    color: "#2775CA",
  },
  EURC: {
    address: "0x89B50855Aa3bE2F677cD6303Cec089B5F319D72a" as `0x${string}`,
    symbol: "EURC",
    name: "Euro Coin",
    decimals: 6,
    icon: "E",
    color: "#0052FF",
  },
} as const;

// ABI mínimo para tokens ERC-20
export const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)",
] as const;

// Tenta trocar para a rede Arc; se não existir (4902), adiciona a rede
export async function switchToArcNetwork(): Promise<boolean> {
  if (typeof window === "undefined" || !window.ethereum) {
    return false;
  }

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: ARC_TESTNET.chainIdHex }],
    });
    return true;
  } catch (error: unknown) {
    const err = error as { code?: number; message?: string };

    console.error("[arc-config] Erro ao trocar rede — code:", err?.code, "message:", err?.message);

    if (err?.code === 4902) {
      // Rede ainda não adicionada na carteira — tenta adicionar
      return addArcNetwork();
    }

    if (err?.code === 4001) {
      // Usuário rejeitou
      console.warn("[arc-config] Usuário rejeitou a troca de rede");
      return false;
    }

    if (err?.code === -32602) {
      console.error("[arc-config] Parâmetros inválidos ao trocar de rede");
      return false;
    }

    return false;
  }
}

// Adiciona a rede Arc Testnet na carteira
export async function addArcNetwork(): Promise<boolean> {
  if (typeof window === "undefined" || !window.ethereum) {
    return false;
  }

  try {
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: ARC_TESTNET.chainIdHex,
          chainName: ARC_TESTNET.name,
          nativeCurrency: ARC_TESTNET.currency,
          rpcUrls: [ARC_TESTNET.rpcUrl],
          blockExplorerUrls: [ARC_TESTNET.explorer],
        },
      ],
    });
    return true;
  } catch (error: unknown) {
    const err = error as { code?: number; message?: string };
    console.error("[arc-config] Erro ao adicionar rede Arc — code:", err?.code, "message:", err?.message);

    if (err?.code === 4001) {
      console.warn("[arc-config] Usuário rejeitou adicionar a rede");
    }

    return false;
  }
}

// Tipo para o token
export type TokenInfo = typeof TOKENS.USDC | typeof TOKENS.EURC;
export type TokenSymbol = keyof typeof TOKENS;
