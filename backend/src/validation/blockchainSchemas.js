const { z } = require("zod");

const transactionHashPattern = /^0x[a-fA-F0-9]{64}$/;
const walletAddressPattern = /^0x[a-fA-F0-9]{40}$/;

const blockchainTransactionSchema = z.object({
  transactionHash: z.string().trim().regex(transactionHashPattern, "Enter a valid transaction hash.")
});

const walletPayloadSchema = z.object({
  walletAddress: z
    .string()
    .trim()
    .regex(walletAddressPattern, "Enter a valid Ethereum wallet address.")
});

module.exports = {
  blockchainTransactionSchema,
  walletPayloadSchema
};
