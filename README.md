# Auction dApp — Smart Contract Auction on Ethereum

A timed English auction written in **Solidity** and tested with **Hardhat**. A seller deploys the contract for one item with a minimum price and a duration; bidders send ETH, the highest bid wins, the seller is paid when the auction is closed, and outbid users withdraw their funds.

![Solidity](https://img.shields.io/badge/Solidity-0.8.19-363636?style=flat&logo=solidity&logoColor=white)
![Hardhat](https://img.shields.io/badge/Hardhat-FFF100?style=flat&logo=ethereum&logoColor=black)
![ethers.js](https://img.shields.io/badge/ethers.js-v6-2535A0?style=flat)

## How it works

```mermaid
sequenceDiagram
    participant S as Seller
    participant C as Auction contract
    participant B as Bidders
    S->>C: deploy(item, description, minPrice, durationMinutes)
    B->>C: placeBid() + ETH (before end time)
    C-->>B: event NewBid
    Note over C: auction end time reached
    B->>C: endAuction()
    C->>S: transfer highest bid
    C-->>B: event AuctionEnded
    B->>C: withdraw() (outbid bidders)
    C-->>B: refund + event Refunded
```

## Contract API (`contracts/Auction.sol`)

| Function | Who | What it does |
| --- | --- | --- |
| `constructor(itemName, itemDescription, startingPrice, durationInMinutes)` | seller | Creates the auction; the deployer becomes the seller. |
| `placeBid()` *payable* | anyone, before end | Adds `msg.value` to the bidder's total. The total must be ≥ the starting price and > the current highest bid. |
| `endAuction()` | anyone, after end | Finalizes once and transfers the highest bid to the seller. |
| `withdraw()` | outbid bidders | Returns the caller's deposited bids. |
| `getAuctionInfo()` | view | Item, minimum price, current bid, current winner, time left, ended flag. |
| `getTimeRemaining()`, `getBidCount()` | view | Seconds left; number of bids in `bidHistory`. |

Events: `NewBid`, `AuctionEnded`, `Refunded`. Access rules are enforced with the `onlyBeforeEnd`, `onlyAfterEnd` and `onlyNotEnded` modifiers.

## Run locally

```bash
npm install
npx hardhat test                                       # run the test suite
npx hardhat node                                       # local chain on :8545 (keep it open)
npx hardhat run scripts/deploy.js --network localhost  # deploy a sample auction
```

`scripts/deploy.js` deploys a sample item with a 0.1 ETH minimum and a 30-minute duration. On Windows, `start.bat` does all three steps and copies the ABI to a sibling `auction-frontend` project.

## Tests (`test/Auction.test.js`)

1. Initializes the auction correctly
2. Accepts a valid bid
3. Rejects a bid below the minimum price
4. Handles overbids correctly
5. Refunds losing bidders

## Project structure

```
contracts/Auction.sol   the auction contract
scripts/deploy.js       deployment script
test/Auction.test.js    Hardhat + Chai tests
start.bat               local node + deploy + ABI copy (Windows)
```

## Authors

Reda Jelfa · Marwa Hanini
