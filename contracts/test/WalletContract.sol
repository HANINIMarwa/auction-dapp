// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "../Auction.sol";

/// Only for the tests: a wallet that is a contract. Like a multisig, it needs
/// more than 2300 gas to receive ETH. It can also try to withdraw twice.
contract WalletContract {
    Auction public auction;
    uint256 public payments;
    bool public attack;
    bool public attackSucceeded;

    function createAuction() external {
        auction = new Auction("Item", "Description", 0.1 ether, 10);
    }

    function join(Auction _auction, bool _attack) external payable {
        auction = _auction;
        attack = _attack;
        auction.placeBid{value: msg.value}();
    }

    function withdraw() external {
        auction.withdraw();
    }

    receive() external payable {
        payments += 1;
        if (attack) {
            try auction.withdraw() {
                attackSucceeded = true;
            } catch {}
        }
    }
}
