// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract FlashDeal {
    struct Deal {
        address seller;
        string title;
        string description;
        uint256 price;
        uint256 maxBuyers;
        uint256 bought;
        uint256 expiresAt;
        bool active;
        uint256 createdAt;
    }

    Deal[] public deals;
    mapping(uint256 => mapping(address => bool)) public hasBought;
    mapping(address => uint256[]) private myDeals;
    mapping(address => uint256[]) private myPurchases;

    function create(string calldata title, string calldata description, uint256 price, uint256 maxBuyers, uint256 durationMinutes) external returns (uint256) {
        uint256 id = deals.length;
        deals.push(Deal(msg.sender, title, description, price, maxBuyers, 0, block.timestamp + durationMinutes * 1 minutes, true, block.timestamp));
        myDeals[msg.sender].push(id);
        return id;
    }

    function buy(uint256 id) external payable {
        Deal storage d = deals[id];
        require(d.active, "Not active");
        require(block.timestamp < d.expiresAt, "Expired");
        require(!hasBought[id][msg.sender], "Already bought");
        require(d.bought < d.maxBuyers, "Sold out");
        require(msg.value == d.price, "Wrong price");
        hasBought[id][msg.sender] = true;
        d.bought++;
        myPurchases[msg.sender].push(id);
        payable(d.seller).transfer(msg.value);
    }

    function deactivate(uint256 id) external {
        require(deals[id].seller == msg.sender, "Not seller");
        deals[id].active = false;
    }

    function getDeal(uint256 id) external view returns (Deal memory) { return deals[id]; }
    function getActive(uint256 count) external view returns (Deal[] memory) {
        uint256 total = deals.length;
        uint256 found = 0;
        for (uint256 i = 0; i < total; i++) {
            if (deals[i].active && block.timestamp < deals[i].expiresAt) found++;
        }
        uint256 n = found < count ? found : count;
        Deal[] memory result = new Deal[](n);
        uint256 idx = 0;
        for (uint256 i = total; i > 0 && idx < n; i--) {
            if (deals[i-1].active && block.timestamp < deals[i-1].expiresAt) result[idx++] = deals[i-1];
        }
        return result;
    }
    function getMyDeals() external view returns (uint256[] memory) { return myDeals[msg.sender]; }
    function getMyPurchases() external view returns (uint256[] memory) { return myPurchases[msg.sender]; }
    function totalDeals() external view returns (uint256) { return deals.length; }
}
