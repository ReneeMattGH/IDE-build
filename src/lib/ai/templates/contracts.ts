export const CONTRACT_TEMPLATES = {
  erc20: (name: string, symbol: string) => `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ${name} is ERC20, Ownable {
    constructor() ERC20("${name}", "${symbol}") Ownable(msg.sender) {
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }

    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }
}`,

  erc721: (name: string, symbol: string) => `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ${name} is ERC721, Ownable {
    uint256 private _nextTokenId;

    constructor() ERC721("${name}", "${symbol}") Ownable(msg.sender) {}

    function safeMint(address to) public onlyOwner {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
    }
}`,

  dao: (name: string) => `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ${name}DAO {
    struct Proposal {
        string description;
        uint256 voteCount;
        bool executed;
    }

    mapping(uint256 => Proposal) public proposals;
    uint256 public proposalCount;

    function createProposal(string memory _description) external {
        proposalCount++;
        proposals[proposalCount] = Proposal(_description, 0, false);
    }

    function vote(uint256 _proposalId) external {
        require(_proposalId > 0 && _proposalId <= proposalCount, "Invalid proposal");
        proposals[_proposalId].voteCount++;
    }
}`,

  staking: (name: string) => `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract ${name}Staking {
    IERC20 public stakingToken;
    mapping(address => uint256) public balances;

    constructor(address _token) {
        stakingToken = IERC20(_token);
    }

    function stake(uint256 _amount) external {
        stakingToken.transferFrom(msg.sender, address(this), _amount);
        balances[msg.sender] += _amount;
    }

    function withdraw(uint256 _amount) external {
        require(balances[msg.sender] >= _amount, "Insufficient balance");
        balances[msg.sender] -= _amount;
        stakingToken.transfer(msg.sender, _amount);
    }
}`,

  nftMarketplaceWithRoyalties: (marketplaceName: string, nftContractName: string) => `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ${nftContractName} is ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;

    constructor() ERC721("${nftContractName}", "MNFT") Ownable(msg.sender) {}

    function mint(address to, string memory uri) external onlyOwner returns (uint256) {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        return tokenId;
    }
}

contract ${marketplaceName} is Ownable {
    struct Listing {
        uint256 id;
        address seller;
        address nftAddress;
        uint256 tokenId;
        uint256 price;
        uint96 royaltyBps;
        bool sold;
    }

    uint256 public nextListingId;
    mapping(uint256 => Listing) public listings;

    event Listed(
        uint256 indexed id,
        address indexed seller,
        address indexed nftAddress,
        uint256 tokenId,
        uint256 price,
        uint96 royaltyBps
    );

    event Purchased(
        uint256 indexed id,
        address indexed buyer,
        address indexed nftAddress,
        uint256 tokenId,
        uint256 price
    );

    function listItem(
        address nftAddress,
        uint256 tokenId,
        uint256 price,
        uint96 royaltyBps
    ) external {
        require(price > 0, "Price must be greater than zero");
        require(royaltyBps <= 10_000, "Invalid royalty");

        IERC721(nftAddress).transferFrom(msg.sender, address(this), tokenId);

        uint256 id = nextListingId++;
        listings[id] = Listing({
            id: id,
            seller: msg.sender,
            nftAddress: nftAddress,
            tokenId: tokenId,
            price: price,
            royaltyBps: royaltyBps,
            sold: false
        });

        emit Listed(id, msg.sender, nftAddress, tokenId, price, royaltyBps);
    }

    function buyItem(uint256 id) external payable {
        Listing storage listing = listings[id];
        require(!listing.sold, "Already sold");
        require(msg.value == listing.price, "Invalid value");

        listing.sold = true;

        uint256 royaltyAmount = (listing.price * listing.royaltyBps) / 10_000;
        uint256 sellerAmount = listing.price - royaltyAmount;

        if (royaltyAmount > 0) {
            payable(owner()).transfer(royaltyAmount);
        }
        payable(listing.seller).transfer(sellerAmount);

        IERC721(listing.nftAddress).transferFrom(address(this), msg.sender, listing.tokenId);

        emit Purchased(id, msg.sender, listing.nftAddress, listing.tokenId, listing.price);
    }

    function getListings() external view returns (Listing[] memory result) {
        result = new Listing[](nextListingId);
        for (uint256 i = 0; i < nextListingId; i++) {
            result[i] = listings[i];
        }
    }
}`
};
