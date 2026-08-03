import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { blockchainEnabled, sepoliaChainId } from "@/lib/constants";
import { getWalletSnapshot, requestWalletConnection, ensureSepoliaNetwork } from "@/lib/blockchain";

const BlockchainContext = createContext(null);

export function BlockchainProvider({ children }) {
  const [wallet, setWallet] = useState({
    available: false,
    account: "",
    chainId: null,
    isCorrectNetwork: false,
    isLoading: blockchainEnabled,
    isConnecting: false
  });

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      if (!blockchainEnabled) {
        setWallet((current) => ({
          ...current,
          available: false,
          isLoading: false,
          isCorrectNetwork: false
        }));
        return;
      }

      try {
        const snapshot = await getWalletSnapshot();
        if (!cancelled) {
          setWallet((current) => ({
            ...current,
            ...snapshot,
            isLoading: false
          }));
        }
      } catch {
        if (!cancelled) {
          setWallet((current) => ({
            ...current,
            isLoading: false
          }));
        }
      }
    }

    refresh();

    if (!window.ethereum) {
      return () => {
        cancelled = true;
      };
    }

    function handleAccountsChanged(accounts) {
      setWallet((current) => ({
        ...current,
        account: accounts?.[0] || "",
        available: true
      }));
    }

    function handleChainChanged(chainIdHex) {
      const chainId = Number.parseInt(chainIdHex, 16);
      setWallet((current) => ({
        ...current,
        chainId,
        isCorrectNetwork: chainId === sepoliaChainId
      }));
    }

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      cancelled = true;
      window.ethereum?.removeListener?.("accountsChanged", handleAccountsChanged);
      window.ethereum?.removeListener?.("chainChanged", handleChainChanged);
    };
  }, []);

  async function connectWallet() {
    setWallet((current) => ({ ...current, isConnecting: true }));
    try {
      await requestWalletConnection();
      const snapshot = await ensureSepoliaNetwork();
      setWallet((current) => ({
        ...current,
        ...snapshot,
        available: true,
        isConnecting: false
      }));
      return snapshot;
    } catch (error) {
      setWallet((current) => ({ ...current, isConnecting: false }));
      throw error;
    }
  }

  const value = useMemo(
    () => ({
      ...wallet,
      enabled: blockchainEnabled,
      connectWallet
    }),
    [wallet]
  );

  return <BlockchainContext.Provider value={value}>{children}</BlockchainContext.Provider>;
}

export function useBlockchain() {
  const value = useContext(BlockchainContext);

  if (!value) {
    throw new Error("useBlockchain must be used within BlockchainProvider.");
  }

  return value;
}
