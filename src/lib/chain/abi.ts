// ABI subset for PetRacingSystem @ 0xF6Ed2a53F311352c869e268601AAe5B78B9a9650
// Source: contracts-zk/src/gigaverse/petRacing/ (PetRacingSystem.sol, RaceTypes.sol)
// Functions and errors used by F003; extend as needed for future features.
export const PET_RACING_ABI = [
  // ── Read ──────────────────────────────────────────────────────────────────
  {
    name: "getRaceJoinFee",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "raceId", type: "uint256" },
      { name: "account", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "canPetRace",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "petId", type: "uint256" },
      { name: "owner", type: "address" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    name: "getPetCooldownEnd",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "petId", type: "uint256" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "getPetPayout",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "raceId", type: "uint256" },
      { name: "petId", type: "uint256" },
    ],
    outputs: [
      { name: "amount", type: "uint256" },
      { name: "claimed", type: "bool" },
      { name: "raceAmount", type: "uint256" },
      { name: "jackpotAmount", type: "uint256" },
    ],
  },
  // ── Write ─────────────────────────────────────────────────────────────────
  {
    name: "joinRace",
    type: "function",
    stateMutability: "payable",
    inputs: [
      { name: "raceId", type: "uint256" },
      { name: "petId", type: "uint256" },
      { name: "hookData", type: "bytes" },
    ],
    outputs: [],
  },
  {
    // OPEN only, callable after leaveCooldownSecs; refunds entry fee
    name: "leaveRace",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "raceId", type: "uint256" },
      { name: "petId", type: "uint256" },
    ],
    outputs: [],
  },
  {
    name: "claimReward",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "raceId", type: "uint256" },
      { name: "petId", type: "uint256" },
    ],
    outputs: [],
  },
  // ── Custom errors (RaceTypes.sol) — enables viem to decode revert reasons ─
  { name: "RaceFull",          type: "error", inputs: [] },
  { name: "WrongEntryFee",     type: "error", inputs: [{ name: "expected", type: "uint256" }, { name: "provided", type: "uint256" }] },
  { name: "PetLocked",         type: "error", inputs: [{ name: "petId", type: "uint256" }] },
  { name: "JoinNotAllowed",    type: "error", inputs: [] },
  { name: "PetAlreadyInRace",  type: "error", inputs: [{ name: "raceId", type: "uint256" }, { name: "petId", type: "uint256" }] },
  { name: "PetNotHatched",     type: "error", inputs: [{ name: "petId", type: "uint256" }] },
  { name: "NotPetOwner",       type: "error", inputs: [{ name: "petId", type: "uint256" }] },
  { name: "RaceNotOpen",       type: "error", inputs: [] },
  { name: "PetOnCooldown",     type: "error", inputs: [{ name: "petId", type: "uint256" }, { name: "cooldownEnd", type: "uint256" }] },
  // leaveRace-specific reverts (RaceTypes.sol)
  { name: "PetNotInRace",      type: "error", inputs: [{ name: "raceId", type: "uint256" }, { name: "petId", type: "uint256" }] },
  { name: "LeaveCooldownActive", type: "error", inputs: [{ name: "leaveAllowedAt", type: "uint256" }] },
  { name: "LeaveNotAllowed",   type: "error", inputs: [] },
] as const;

// Minimal ABI for GigaPetNFT — approval check/grant for joinRace + ownership queries
export const GIGA_PET_NFT_ABI = [
  {
    name: "isApprovedForAll",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "operator", type: "address" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    name: "setApprovalForAll",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "operator", type: "address" },
      { name: "approved", type: "bool" },
    ],
    outputs: [],
  },
  // ERC721 Transfer event — used to enumerate all tokens owned via getLogs
  {
    name: "Transfer",
    type: "event",
    inputs: [
      { name: "from", type: "address", indexed: true },
      { name: "to", type: "address", indexed: true },
      { name: "tokenId", type: "uint256", indexed: true },
    ],
  },
] as const;
