import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  const POOL_ADDRESS = "0x7127707D0515D465567A22A012a6740A3aA60501";

  // 1. Get Pool and Token info
  // Using a minimal ABI to get the token addresses first
  const poolBase = await ethers.getContractAt([
    "function token0() external view returns (address)",
    "function token1() external view returns (address)"
  ], POOL_ADDRESS);

  const usdcAddress = await poolBase.token0();
  const usdc = await ethers.getContractAt([
    "function transfer(address to, uint256 amount) external returns (bool)",
    "function balanceOf(address account) external view returns (uint256)",
    "function approve(address spender, uint256 amount) external returns (bool)"
  ], usdcAddress);

  console.log("💧 Step 1: Funding Pool...");
  const balance = await usdc.balanceOf(deployer.address);
  if (balance > 0n) {
      await usdc.transfer(POOL_ADDRESS, balance / 10n); // Send 10% of balance to pool
      console.log("✅ Pool Funded");
  }

  console.log("🔓 Step 2: Approving Pool...");
  await usdc.approve(POOL_ADDRESS, ethers.MaxUint256);

  console.log("🚀 Step 3: Executing Swap...");

  // We try the two possible Valantis Swap Signatures
  const signatures = [
    "function swap(address recipient, bool zeroForOne, uint256 amountIn, uint160 sqrtPriceLimitX96, bytes data)",
    "function swap((bool isSwapCallback, bool isZeroToOne, uint256 amountIn, uint256 amountOutMin, uint256 deadline, address recipient, address swapTokenOut, (bytes externalContext, bytes verifierContext, bytes swapCallbackContext, bytes swapFeeModuleContext) swapContext) _swapParams)"
  ];

  for (const sig of signatures) {
    try {
      const contract = new ethers.Contract(POOL_ADDRESS, [sig], deployer);
      let tx;

      if (sig.includes("Params")) {
        // Try Struct Version
        tx = await contract.swap({
          isSwapCallback: false,
          isZeroToOne: true,
          amountIn: ethers.parseUnits("1", 6),
          amountOutMin: 0,
          deadline: Math.floor(Date.now() / 1000) + 3600,
          recipient: deployer.address,
          swapTokenOut: await poolBase.token1(),
          swapContext: { externalContext: "0x", verifierContext: "0x", swapCallbackContext: "0x", swapFeeModuleContext: "0x" }
        });
      } else {
        // Try Flat Version
        tx = await contract.swap(deployer.address, true, ethers.parseUnits("1", 6), 0, "0x");
      }

      console.log("⏳ Transaction sent, waiting...");
      await tx.wait();
      console.log("🔥 SUCCESS! Swap executed with signature:", sig.split('(')[0]);
      return; // Exit if successful
    } catch (e: any) {
      console.log(`❌ Signature failed, trying next...`);
    }
  }

  console.log("‼️ All swap attempts failed. Check if the POOL_ADDRESS is correct.");
}

main().catch(console.error);