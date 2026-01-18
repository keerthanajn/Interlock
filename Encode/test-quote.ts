import { ethers } from "hardhat";

async function main() {
  // Use the ALM address from your successful deployment output
  const ALM_ADDRESS = "0x803C9E7ee32521Ee924506e06E378D0Aa00C83D7"; 
  
  const [deployer] = await ethers.getSigners();
  const alm = await ethers.getContractAt("HyperliquidALM", ALM_ADDRESS);

  console.log("--- 🧪 Testing Hyperliquid ALM Quote Logic ---");

  // This matches your struct: ALMLiquidityQuoteInput
  const quoteInput = {
    isZeroToOne: true,                // Selling HYPE/BTC for USDC
    amountInMinusFee: ethers.parseUnits("1.0", 18), 
    feeInBips: 10,                    
    sender: deployer.address,
    recipient: deployer.address,
    tokenOutSwap: ethers.ZeroAddress 
  };

  try {
    // Calling the function
    const quote = await alm.getLiquidityQuote(
      quoteInput,
      "0x", 
      "0x"
    );

    console.log(`✅ Success!`);
    console.log(`Input Amount: 1.0 Asset`);
    console.log(`Output Quote: ${ethers.formatUnits(quote.amountOut, 18)} USDC`);
    console.log(`Input Filled: ${ethers.formatUnits(quote.amountInFilled, 18)}`);

    if (quote.amountOut > 0n) {
      console.log("\n✨ CONGRATULATIONS: Your Execution-Aware ALM is functional.");
    }

  } catch (error) {
    console.error("❌ Math Error:", error);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});