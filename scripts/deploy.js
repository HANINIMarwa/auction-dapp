const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploiement avec :", deployer.address);

  const Auction = await ethers.getContractFactory("Auction");
  const auction = await Auction.deploy(
    "MacBook Pro 2024",
    "16GB RAM, SSD 512GB",
    ethers.parseEther("0.1"),
    30
  );

  await auction.waitForDeployment();
  console.log("Contrat deploye a :", await auction.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
