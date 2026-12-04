/** @typedef {"ammora-v4-registered-curve" | "erc20-compatible" | "unclassified-contract" | "externally-owned-account"} ContractClassification */

/**
 * Classify only what the supplied on-chain checks establish.
 * @param {{ hasBytecode: boolean, hasAmmoraCurve: boolean, erc20Compatible: boolean }} input
 * @returns {ContractClassification}
 */
export function classifyContract({ hasBytecode, hasAmmoraCurve, erc20Compatible }) {
  if (!hasBytecode) return "externally-owned-account";
  if (hasAmmoraCurve) return "ammora-v4-registered-curve";
  if (erc20Compatible) return "erc20-compatible";
  return "unclassified-contract";
}

/** @param {string | undefined} bytecode */
export function getBytecodeBytes(bytecode) {
  if (!bytecode || bytecode === "0x") return 0;
  return (bytecode.length - 2) / 2;
}
