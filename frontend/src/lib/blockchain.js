import {
  BrowserProvider,
  Contract,
  getAddress,
  isAddress
} from "ethers";
import contractAbi from "@blockchain/abi/SafeAssetRegistry.abi.json";
import {
  blockchainEnabled,
  contractAddress,
  sepoliaChainId,
  sepoliaExplorerBaseUrl
} from "@/lib/constants";

function getEthereum() {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed in this browser.");
  }

  return window.ethereum;
}

function assertBlockchainEnabled() {
  if (!blockchainEnabled) {
    throw new Error("Blockchain integration is disabled in the frontend environment.");
  }
}

function ensureContractAddress() {
  if (!contractAddress || !isAddress(contractAddress)) {
    throw new Error("The configured SafeAssetRegistry contract address is invalid.");
  }

  return getAddress(contractAddress);
}

function getExpectedChainIdHex() {
  return `0x${sepoliaChainId.toString(16)}`;
}

export function getTransactionUrl(transactionHash) {
  if (!transactionHash) {
    return "";
  }

  return `${sepoliaExplorerBaseUrl}/tx/${transactionHash}`;
}

export async function getWalletSnapshot() {
  if (!window.ethereum) {
    return {
      available: false,
      account: "",
      chainId: null,
      isCorrectNetwork: false
    };
  }

  const ethereum = getEthereum();
  const [accounts, chainIdHex] = await Promise.all([
    ethereum.request({ method: "eth_accounts" }),
    ethereum.request({ method: "eth_chainId" })
  ]);
  const chainId = Number.parseInt(chainIdHex, 16);

  return {
    available: true,
    account: accounts?.[0] ? getAddress(accounts[0]) : "",
    chainId,
    isCorrectNetwork: chainId === sepoliaChainId
  };
}

export async function requestWalletConnection() {
  assertBlockchainEnabled();
  const ethereum = getEthereum();

  try {
    const accounts = await ethereum.request({ method: "eth_requestAccounts" });
    return accounts?.[0] ? getAddress(accounts[0]) : "";
  } catch (error) {
    if (error?.code === 4001) {
      throw new Error("MetaMask account connection was rejected.");
    }

    throw error;
  }
}

export async function ensureSepoliaNetwork() {
  assertBlockchainEnabled();
  const ethereum = getEthereum();
  const snapshot = await getWalletSnapshot();

  if (snapshot.chainId === sepoliaChainId) {
    return snapshot;
  }

  try {
    await ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: getExpectedChainIdHex() }]
    });
  } catch (error) {
    if (error?.code === 4001) {
      throw new Error("Sepolia network switch was rejected in MetaMask.");
    }

    throw new Error("Unable to switch MetaMask to Sepolia.");
  }

  return getWalletSnapshot();
}

async function getSignerContract() {
  assertBlockchainEnabled();
  const connectedAccount = await requestWalletConnection();
  const networkState = await ensureSepoliaNetwork();
  const provider = new BrowserProvider(getEthereum());
  const signer = await provider.getSigner();
  const signerAddress = getAddress(await signer.getAddress());

  if (!connectedAccount || signerAddress !== connectedAccount) {
    throw new Error("The selected MetaMask account could not be verified.");
  }

  if (!networkState.isCorrectNetwork) {
    throw new Error("MetaMask is not connected to Sepolia.");
  }

  const contract = new Contract(ensureContractAddress(), contractAbi, signer);

  return {
    provider,
    signer,
    signerAddress,
    contract
  };
}

export async function readTechnicianAuthorization(walletAddress) {
  assertBlockchainEnabled();
  if (!isAddress(walletAddress)) {
    throw new Error("The technician wallet address is invalid.");
  }

  const provider = new BrowserProvider(getEthereum());
  const contract = new Contract(ensureContractAddress(), contractAbi, provider);
  return contract.isAuthorizedTechnician(getAddress(walletAddress));
}

export async function registerAssetOnChain(assetCode, metadataHash) {
  const { contract } = await getSignerContract();
  return contract.registerAsset(assetCode, metadataHash);
}

export async function recordInspectionOnChain(inspectionCode, assetCode, recordHash, condition) {
  const { contract } = await getSignerContract();
  return contract.recordInspection(inspectionCode, assetCode, recordHash, condition);
}

export async function authorizeTechnicianOnChain(walletAddress) {
  if (!isAddress(walletAddress)) {
    throw new Error("The technician wallet address is invalid.");
  }

  const { contract } = await getSignerContract();
  return contract.authorizeTechnician(getAddress(walletAddress));
}

export async function revokeTechnicianOnChain(walletAddress) {
  if (!isAddress(walletAddress)) {
    throw new Error("The technician wallet address is invalid.");
  }

  const { contract } = await getSignerContract();
  return contract.revokeTechnician(getAddress(walletAddress));
}
