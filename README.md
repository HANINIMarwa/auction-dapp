# Auction dApp

A smart contract that runs a timed auction on Ethereum. The highest bid wins, the seller is paid at the end, and the other bidders can take their money back.

## How it works

1. **Create:** the seller deploys the contract with an item, a minimum price and a duration.
2. **Bid:** bidders send ETH before the end. A bidder's total must be higher than the current highest bid.
3. **Close:** after the end time, anyone can close the auction, and the seller receives the highest bid.
4. **Refund:** the outbid bidders withdraw their ETH.

## Tools

Solidity 0.8.19, Hardhat, ethers.js, Chai

## Run it

```bash
npm install
npx hardhat test                                       # runs the 18 tests
npx hardhat node                                       # local blockchain, keep it open
npx hardhat run scripts/deploy.js --network localhost  # in a new terminal
```

## Notes

- Limits: this repository has the contract, its tests and a deployment script, but no web interface.
- Authors: Reda Jelfa and Marwa Hanini
- License: the contract is marked MIT
- More: [docs/DETAILS.md](docs/DETAILS.md)
