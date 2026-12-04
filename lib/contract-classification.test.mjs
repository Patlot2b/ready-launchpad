import test from "node:test";
import assert from "node:assert/strict";
import { classifyContract, getBytecodeBytes } from "./contract-classification.mjs";

test("classifies an address without bytecode as an EOA/non-contract at the snapshot", () => {
  assert.equal(classifyContract({ hasBytecode: false, hasAmmoraCurve: false, erc20Compatible: false }), "externally-owned-account");
});

test("registered Ammora curve takes precedence over ERC20 compatibility", () => {
  assert.equal(classifyContract({ hasBytecode: true, hasAmmoraCurve: true, erc20Compatible: true }), "ammora-v4-registered-curve");
});

test("classifies ERC20-compatible contracts without claiming formal verification", () => {
  assert.equal(classifyContract({ hasBytecode: true, hasAmmoraCurve: false, erc20Compatible: true }), "erc20-compatible");
});

test("keeps other bytecode contracts unclassified", () => {
  assert.equal(classifyContract({ hasBytecode: true, hasAmmoraCurve: false, erc20Compatible: false }), "unclassified-contract");
});

test("counts bytecode bytes and handles empty code", () => {
  assert.equal(getBytecodeBytes("0x60016002"), 4);
  assert.equal(getBytecodeBytes("0x"), 0);
  assert.equal(getBytecodeBytes(undefined), 0);
});
