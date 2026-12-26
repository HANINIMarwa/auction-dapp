# Auction dApp: details

Short version: [README](../README.md).

## Sequence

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
| `placeBid()` *payable* | anyone, before end | Adds `msg.value` to the bidder's total. Each payment must be ≥ the starting price, and the new total must be > the current highest bid. |
| `endAuction()` | anyone, after end | Finalizes once and transfers the highest bid to the seller. |
| `withdraw()` | outbid bidders | Returns the caller's deposited bids. The current highest bidder cannot withdraw before the auction is closed. |
| `getAuctionInfo()` | view | Item, minimum price, current bid, current winner, time left, ended flag. |
| `getTimeRemaining()`, `getBidCount()` | view | Seconds left; number of bids in `bidHistory`. |

Events: `NewBid`, `AuctionEnded`, `Refunded`. Access rules are enforced with the `onlyBeforeEnd`, `onlyAfterEnd` and `onlyNotEnded` modifiers.

## Scripts

`scripts/deploy.js` deploys a sample item with a 0.1 ETH minimum and a 30-minute duration.

On Windows, `start.bat` frees port 8545, starts the local node, deploys the contract and copies the ABI to a sibling `auction-frontend` project. That front end is not in this repository.

## Tests (`test/Auction.test.js`)

1. Initializes the auction correctly
2. Accepts a valid bid
3. Rejects a bid below the minimum price
4. Handles overbids correctly
5. Refunds losing bidders
6. Does not let the winner withdraw the winning bid after the auction ends

## Project structure

```
contracts/Auction.sol   the auction contract
scripts/deploy.js       deployment script
test/Auction.test.js    Hardhat + Chai tests
start.bat               local node + deploy + ABI copy (Windows)
```

## License

There is no `LICENSE` file. The contract has an `MIT` SPDX header, and `package.json` says `ISC`.
