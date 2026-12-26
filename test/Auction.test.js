const { expect } = require("chai");
const { ethers } = require("hardhat");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");

describe("Auction Contract", function () {

  let auction, seller, bidder1, bidder2;
  const STARTING_PRICE = ethers.parseEther("0.1");
  const DURATION = 10; // 10 minutes

  beforeEach(async function () {
    [seller, bidder1, bidder2] = await ethers.getSigners();
    const AuctionFactory = await ethers.getContractFactory("Auction");
    auction = await AuctionFactory.connect(seller).deploy(
      "MacBook Pro 2024",
      "16GB RAM, SSD 512GB",
      STARTING_PRICE,
      DURATION
    );
  });

  it("1. Should initialize the auction correctly", async function () {
    expect(await auction.itemName()).to.equal("MacBook Pro 2024");
    expect(await auction.seller()).to.equal(seller.address);
    expect(await auction.ended()).to.equal(false);
    console.log("   Seller:", seller.address);
    console.log("   Item:", await auction.itemName());
  });

  it("2. Should accept a valid bid", async function () {
    const bidAmount = ethers.parseEther("0.5");
    await auction.connect(bidder1).placeBid({ value: bidAmount });
    expect(await auction.highestBid()).to.equal(bidAmount);
    expect(await auction.highestBidder()).to.equal(bidder1.address);
    console.log("   Highest bid:", ethers.formatEther(bidAmount), "ETH");
  });

  it("3. Should reject a bid below the minimum price", async function () {
    const lowBid = ethers.parseEther("0.05");
    await expect(
      auction.connect(bidder1).placeBid({ value: lowBid })
    ).to.be.revertedWith("Bid is below the minimum price");
    console.log("   Low bid correctly rejected");
  });

  it("4. Should handle overbids correctly", async function () {
    await auction.connect(bidder1).placeBid({ value: ethers.parseEther("0.5") });
    await auction.connect(bidder2).placeBid({ value: ethers.parseEther("1.0") });
    expect(await auction.highestBidder()).to.equal(bidder2.address);
    console.log("   New leader: bidder2");
  });

  it("5. Should refund losing bidders", async function () {
    await auction.connect(bidder1).placeBid({ value: ethers.parseEther("0.5") });
    await auction.connect(bidder2).placeBid({ value: ethers.parseEther("1.0") });
    // bidder1 can withdraw since they lost
    await auction.connect(bidder1).withdraw();
    expect(await auction.bids(bidder1.address)).to.equal(0n);
    console.log("   Refund of bidder1 successful");
  });

  it("6. Should not let the winner withdraw the winning bid after the auction ends", async function () {
    await auction.connect(bidder1).placeBid({ value: ethers.parseEther("0.5") });
    await auction.connect(bidder2).placeBid({ value: ethers.parseEther("1.0") });

    await ethers.provider.send("evm_increaseTime", [DURATION * 60]);
    await ethers.provider.send("evm_mine", []);
    await auction.endAuction();

    // The winning bid was paid to the seller, so the winner has nothing to withdraw
    expect(await auction.bids(bidder2.address)).to.equal(0n);
    await expect(
      auction.connect(bidder2).withdraw()
    ).to.be.revertedWith("Nothing to refund");

    // The losing bidder can still get the full refund
    await auction.connect(bidder1).withdraw();
    expect(await ethers.provider.getBalance(await auction.getAddress())).to.equal(0n);
  });

  // Moves the local blockchain after the end of the auction
  async function goToEnd() {
    await ethers.provider.send("evm_increaseTime", [DURATION * 60]);
    await ethers.provider.send("evm_mine", []);
  }

  it("7. Should refuse to close the auction before the end", async function () {
    await expect(auction.endAuction()).to.be.revertedWith("Auction is still ongoing");
  });

  it("8. Should pay the highest bid to the seller, only once", async function () {
    const bid = ethers.parseEther("1.0");
    await auction.connect(bidder1).placeBid({ value: bid });
    await goToEnd();

    // Anyone can close the auction, the money always goes to the seller
    const closing = auction.connect(bidder2).endAuction();
    await expect(closing).to.changeEtherBalances([seller, auction], [bid, -bid]);
    await expect(closing).to.emit(auction, "AuctionEnded").withArgs(bidder1.address, bid);

    await expect(auction.endAuction()).to.be.revertedWith("Auction already finalized");
  });

  it("9. Should close an auction without any bid", async function () {
    await goToEnd();
    await expect(auction.endAuction())
      .to.emit(auction, "AuctionEnded")
      .withArgs(ethers.ZeroAddress, 0n);
  });

  it("10. Should reject a bid after the end", async function () {
    await goToEnd();
    await expect(
      auction.connect(bidder1).placeBid({ value: STARTING_PRICE })
    ).to.be.revertedWith("Auction has already ended");
  });

  it("11. Should reject a bid that does not beat the highest bid", async function () {
    await auction.connect(bidder1).placeBid({ value: ethers.parseEther("0.5") });
    await expect(
      auction.connect(bidder2).placeBid({ value: ethers.parseEther("0.5") })
    ).to.be.revertedWith("Bid is too low");
  });

  it("12. Should add up the payments of a bidder and refund them together", async function () {
    await auction.connect(bidder1).placeBid({ value: ethers.parseEther("0.5") });
    await auction.connect(bidder2).placeBid({ value: ethers.parseEther("0.6") });

    const total = ethers.parseEther("0.8");
    await expect(auction.connect(bidder1).placeBid({ value: ethers.parseEther("0.3") }))
      .to.emit(auction, "NewBid")
      .withArgs(bidder1.address, total, anyValue);
    expect(await auction.highestBid()).to.equal(total);
    expect(await auction.getBidCount()).to.equal(3n);

    await auction.connect(bidder2).placeBid({ value: ethers.parseEther("0.4") });
    const refund = auction.connect(bidder1).withdraw();
    await expect(refund).to.changeEtherBalance(bidder1, total);
    await expect(refund).to.emit(auction, "Refunded").withArgs(bidder1.address, total);
  });

  it("13. Should refuse a withdrawal by the leader or by someone who did not bid", async function () {
    await auction.connect(bidder1).placeBid({ value: STARTING_PRICE });
    await expect(auction.connect(bidder1).withdraw()).to.be.revertedWith(
      "Winner cannot withdraw during an active auction"
    );
    await expect(auction.connect(bidder2).withdraw()).to.be.revertedWith("Nothing to refund");
  });

  it("14. Should describe the auction while it runs and after the end", async function () {
    await auction.connect(bidder1).placeBid({ value: STARTING_PRICE });
    let info = await auction.getAuctionInfo();
    expect(info.name).to.equal("MacBook Pro 2024");
    expect(info.minPrice).to.equal(STARTING_PRICE);
    expect(info.currentBid).to.equal(STARTING_PRICE);
    expect(info.currentWinner).to.equal(bidder1.address);
    expect(info.timeLeft).to.equal(await auction.getTimeRemaining());
    expect(info.timeLeft).to.be.within(1n, BigInt(DURATION * 60));
    expect(info.isEnded).to.equal(false);

    await goToEnd();
    await auction.endAuction();
    info = await auction.getAuctionInfo();
    expect(info.timeLeft).to.equal(0n);
    expect(info.isEnded).to.equal(true);
  });

  describe("With a wallet that is a contract", function () {
    let wallet;

    beforeEach(async function () {
      wallet = await (await ethers.getContractFactory("WalletContract")).deploy();
    });

    it("15. Should pay a seller that is a contract", async function () {
      await wallet.createAuction();
      const sale = await ethers.getContractAt("Auction", await wallet.auction());
      const bid = ethers.parseEther("1.0");
      await sale.connect(bidder1).placeBid({ value: bid });
      await goToEnd();
      await expect(sale.endAuction()).to.changeEtherBalance(wallet, bid);
    });

    it("16. Should refund a bidder that is a contract", async function () {
      const bid = ethers.parseEther("0.5");
      await wallet.join(auction, false, { value: bid });
      await auction.connect(bidder1).placeBid({ value: ethers.parseEther("1.0") });
      await expect(wallet.withdraw()).to.changeEtherBalance(wallet, bid);
    });

    it("17. Should not refund twice a bidder that calls withdraw again", async function () {
      const bid = ethers.parseEther("0.5");
      await wallet.join(auction, true, { value: bid });
      await auction.connect(bidder1).placeBid({ value: ethers.parseEther("1.0") });
      await expect(wallet.withdraw()).to.changeEtherBalance(wallet, bid);
      expect(await wallet.payments()).to.equal(1n);
      expect(await wallet.attackSucceeded()).to.equal(false);
    });
  });

  it("18. Should refuse an auction without duration", async function () {
    const AuctionFactory = await ethers.getContractFactory("Auction");
    await expect(
      AuctionFactory.deploy("Item", "Description", STARTING_PRICE, 0)
    ).to.be.revertedWith("Duration must be positive");
  });

});
