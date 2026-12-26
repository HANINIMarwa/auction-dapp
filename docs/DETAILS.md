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
| `constructor(itemName, itemDescription, startingPrice, durationInMinutes)` | seller | Creates the auction; the deployer becomes the seller. The duration must be positive. |
| `placeBid()` *payable* | anyone, before end | Adds `msg.value` to the bidder's total. Each payment must be ≥ the starting price, and the new total must be > the current highest bid. |
| `endAuction()` | anyone, after end | Finalizes once and transfers the highest bid to the seller. |
| `withdraw()` | outbid bidders | Returns the caller's deposited bids. The current highest bidder cannot withdraw before the auction is closed. |
| `getAuctionInfo()` | view | Item, minimum price, current bid, current winner, time left, ended flag. |
| `getTimeRemaining()`, `getBidCount()` | view | Seconds left; number of bids in `bidHistory`. |

Events: `NewBid`, `AuctionEnded`, `Refunded`. Access rules are enforced with the `onlyBeforeEnd`, `onlyAfterEnd` and `onlyNotEnded` modifiers.

## Scripts

`scripts/deploy.js` deploys a sample item with a 0.1 ETH minimum and a 30-minute duration.

On Windows, `start.bat` frees port 8545, starts the local node, deploys the contract and copies the ABI to a sibling `auction-frontend` project if it exists. That front end is not in this repository.

## Tests (`test/Auction.test.js`)

1. Initializes the auction correctly
2. Accepts a valid bid
3. Rejects a bid below the minimum price
4. Handles overbids correctly
5. Refunds losing bidders
6. Does not let the winner withdraw the winning bid after the auction ends
7. Refuses to close the auction before the end
8. Pays the highest bid to the seller, only once
9. Closes an auction without any bid
10. Rejects a bid after the end
11. Rejects a bid that does not beat the highest bid
12. Adds up the payments of a bidder and refunds them together
13. Refuses a withdrawal by the leader or by someone who did not bid
14. Describes the auction while it runs and after the end
15. Pays a seller that is a contract
16. Refunds a bidder that is a contract
17. Does not refund twice a bidder that calls `withdraw` again
18. Refuses an auction without duration

GitHub Actions runs them on every pull request.

## Limits

- A seller that is a contract and refuses ETH blocks the payment: the highest bid then stays in the auction contract.
- The contract has not been audited. Use it on a local or test network.

## Project structure

```
contracts/Auction.sol   the auction contract
contracts/test/         a wallet contract, used only by the tests
scripts/deploy.js       deployment script
test/Auction.test.js    Hardhat + Chai tests
start.bat               local node + deploy + ABI copy (Windows)
```

## License

There is no `LICENSE` file. The contract has an `MIT` SPDX header, and `package.json` says `ISC`.
