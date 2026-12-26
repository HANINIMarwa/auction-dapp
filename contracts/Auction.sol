// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract Auction {

    address payable public seller;
    string  public itemName;
    string  public itemDescription;
    uint256 public startingPrice;
    uint256 public auctionEndTime;
    bool    public ended;

    address public highestBidder;
    uint256 public highestBid;

    mapping(address => uint256) public bids;

    struct BidRecord {
        address bidder;
        uint256 amount;
        uint256 timestamp;
    }
    BidRecord[] public bidHistory;

    event NewBid(address indexed bidder, uint256 amount, uint256 timestamp);
    event AuctionEnded(address winner, uint256 winningBid);
    event Refunded(address indexed bidder, uint256 amount);

    modifier onlyBeforeEnd() {
        require(block.timestamp < auctionEndTime, "Auction has already ended");
        _;
    }

    modifier onlyAfterEnd() {
        require(block.timestamp >= auctionEndTime, "Auction is still ongoing");
        _;
    }

    modifier onlyNotEnded() {
        require(!ended, "Auction already finalized");
        _;
    }

    constructor(
        string memory _itemName,
        string memory _itemDescription,
        uint256 _startingPrice,
        uint256 _durationInMinutes
    ) {
        require(_durationInMinutes > 0, "Duration must be positive");
        seller          = payable(msg.sender);
        itemName        = _itemName;
        itemDescription = _itemDescription;
        startingPrice   = _startingPrice;
        auctionEndTime  = block.timestamp + (_durationInMinutes * 60);
        ended           = false;
    }

    function placeBid() external payable onlyBeforeEnd {
        require(msg.value >= startingPrice, "Bid is below the minimum price");

        uint256 totalBid = bids[msg.sender] + msg.value;
        require(totalBid > highestBid, "Bid is too low");

        bids[msg.sender] = totalBid;
        highestBidder    = msg.sender;
        highestBid       = totalBid;

        bidHistory.push(BidRecord({
            bidder:    msg.sender,
            amount:    msg.value,
            timestamp: block.timestamp
        }));

        emit NewBid(msg.sender, totalBid, block.timestamp);
    }

    function endAuction() external onlyAfterEnd onlyNotEnded {
        ended = true;
        // The winning bid goes to the seller, so it must not stay refundable
        bids[highestBidder] = 0;
        emit AuctionEnded(highestBidder, highestBid);
        if (highestBid > 0) {
            // call() and not transfer(): a seller that is a contract may need more gas.
            // It is safe because the auction is already marked as ended.
            (bool paid, ) = seller.call{value: highestBid}("");
            require(paid, "Payment to the seller failed");
        }
    }

    function withdraw() external {
        require(
            msg.sender != highestBidder || ended,
            "Winner cannot withdraw during an active auction"
        );
        uint256 amount = bids[msg.sender];
        require(amount > 0, "Nothing to refund");

        // The bid is set to zero before the payment, so it cannot be refunded twice
        bids[msg.sender] = 0;
        emit Refunded(msg.sender, amount);

        (bool paid, ) = payable(msg.sender).call{value: amount}("");
        require(paid, "Refund failed");
    }

    function getTimeRemaining() external view returns (uint256) {
        if (block.timestamp >= auctionEndTime) return 0;
        return auctionEndTime - block.timestamp;
    }

    function getBidCount() external view returns (uint256) {
        return bidHistory.length;
    }

    function getAuctionInfo() external view returns (
    string memory name,
    string memory description,
    uint256 minPrice,
    uint256 currentBid,
    address currentWinner,
    uint256 timeLeft,
    bool isEnded
) {
    uint256 remaining = 0;
    if (block.timestamp < auctionEndTime) {
        remaining = auctionEndTime - block.timestamp;
    }
    return (
        itemName,
        itemDescription,
        startingPrice,
        highestBid,
        highestBidder,
        remaining,
        ended
    );
}
}