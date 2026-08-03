// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title SafeAssetRegistry
/// @author SafeAsset Chain
/// @notice Stores immutable asset-registration and inspection-proof records for Phase 2A.
/// @dev Full asset and inspection payloads remain in SQLite. This contract stores only proof data.
contract SafeAssetRegistry {
    /// @notice Immutable contract owner and registrar.
    address public immutable owner;

    struct AssetProof {
        string assetCode;
        bytes32 metadataHash;
        uint256 registeredAt;
        address registeredBy;
        bool isActive;
        bool exists;
    }

    struct InspectionProof {
        string inspectionCode;
        string assetCode;
        bytes32 recordHash;
        string condition;
        uint256 recordedAt;
        address recordedBy;
        bool exists;
    }

    mapping(address => bool) private authorizedTechnicians;
    mapping(bytes32 => AssetProof) private assetProofs;
    mapping(bytes32 => InspectionProof) private inspectionProofs;

    error OnlyOwner();
    error OnlyAuthorizedTechnician();
    error ZeroAddress();
    error EmptyIdentifier(string fieldName);
    error ZeroHash(string fieldName);
    error EmptyCondition();
    error AssetAlreadyRegistered(string assetCode);
    error UnknownAsset(string assetCode);
    error AssetAlreadyDecommissioned(string assetCode);
    error InspectionAlreadyRecorded(string inspectionCode);
    error UnknownInspection(string inspectionCode);
    error TechnicianAlreadyAuthorized(address technician);
    error TechnicianNotAuthorized(address technician);

    event TechnicianAuthorized(
        address indexed technician,
        address indexed authorizedBy,
        uint256 timestamp
    );
    event TechnicianRevoked(
        address indexed technician,
        address indexed revokedBy,
        uint256 timestamp
    );
    event AssetRegistered(
        string assetCode,
        bytes32 indexed assetKey,
        bytes32 metadataHash,
        address indexed registrar,
        uint256 timestamp
    );
    event AssetDecommissioned(
        string assetCode,
        bytes32 indexed assetKey,
        address indexed registrar,
        uint256 timestamp
    );
    event InspectionRecorded(
        string inspectionCode,
        string assetCode,
        bytes32 indexed inspectionKey,
        bytes32 recordHash,
        string condition,
        address indexed technician,
        uint256 timestamp
    );

    /// @notice Deploys the registry and sets the deployer as the immutable owner.
    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert OnlyOwner();
        _;
    }

    modifier onlyAuthorizedTechnician() {
        if (!authorizedTechnicians[msg.sender]) revert OnlyAuthorizedTechnician();
        _;
    }

    /// @notice Authorizes a technician wallet to record inspection proofs.
    /// @param technician The wallet address to authorize.
    function authorizeTechnician(address technician) external onlyOwner {
        if (technician == address(0)) revert ZeroAddress();
        if (authorizedTechnicians[technician]) {
            revert TechnicianAlreadyAuthorized(technician);
        }

        authorizedTechnicians[technician] = true;

        emit TechnicianAuthorized(technician, msg.sender, block.timestamp);
    }

    /// @notice Revokes a technician wallet so it can no longer record inspections.
    /// @param technician The wallet address to revoke.
    function revokeTechnician(address technician) external onlyOwner {
        if (technician == address(0)) revert ZeroAddress();
        if (!authorizedTechnicians[technician]) {
            revert TechnicianNotAuthorized(technician);
        }

        authorizedTechnicians[technician] = false;

        emit TechnicianRevoked(technician, msg.sender, block.timestamp);
    }

    /// @notice Checks whether a wallet is currently authorized to record inspection proofs.
    /// @param technician The wallet address to check.
    /// @return True when the technician wallet is authorized.
    function isAuthorizedTechnician(address technician) external view returns (bool) {
        if (technician == address(0)) revert ZeroAddress();

        return authorizedTechnicians[technician];
    }

    /// @notice Registers a new asset proof.
    /// @param assetCode The off-chain asset identifier.
    /// @param metadataHash The bytes32 hash of the off-chain asset metadata payload.
    function registerAsset(string calldata assetCode, bytes32 metadataHash) external onlyOwner {
        _requireNonEmpty(assetCode, "assetCode");
        _requireNonZeroHash(metadataHash, "metadataHash");

        bytes32 assetKey = _identifierKey(assetCode);
        if (assetProofs[assetKey].exists) revert AssetAlreadyRegistered(assetCode);

        assetProofs[assetKey] = AssetProof({
            assetCode: assetCode,
            metadataHash: metadataHash,
            registeredAt: block.timestamp,
            registeredBy: msg.sender,
            isActive: true,
            exists: true
        });

        emit AssetRegistered(assetCode, assetKey, metadataHash, msg.sender, block.timestamp);
    }

    /// @notice Decommissions an existing asset so no new inspections can be recorded for it.
    /// @param assetCode The off-chain asset identifier.
    function decommissionAsset(string calldata assetCode) external onlyOwner {
        _requireNonEmpty(assetCode, "assetCode");

        bytes32 assetKey = _identifierKey(assetCode);
        AssetProof storage assetProof = assetProofs[assetKey];

        if (!assetProof.exists) revert UnknownAsset(assetCode);
        if (!assetProof.isActive) revert AssetAlreadyDecommissioned(assetCode);

        assetProof.isActive = false;

        emit AssetDecommissioned(assetCode, assetKey, msg.sender, block.timestamp);
    }

    /// @notice Records an immutable on-chain proof for an inspection stored off-chain.
    /// @param inspectionCode The off-chain inspection identifier.
    /// @param assetCode The related off-chain asset identifier.
    /// @param recordHash The SHA-256 inspection record hash cast to bytes32.
    /// @param condition The inspection condition or resulting status label.
    function recordInspection(
        string calldata inspectionCode,
        string calldata assetCode,
        bytes32 recordHash,
        string calldata condition
    ) external onlyAuthorizedTechnician {
        _requireNonEmpty(inspectionCode, "inspectionCode");
        _requireNonEmpty(assetCode, "assetCode");
        _requireNonZeroHash(recordHash, "recordHash");
        if (bytes(condition).length == 0) revert EmptyCondition();

        bytes32 inspectionKey = _identifierKey(inspectionCode);
        if (inspectionProofs[inspectionKey].exists) {
            revert InspectionAlreadyRecorded(inspectionCode);
        }

        bytes32 assetKey = _identifierKey(assetCode);
        AssetProof storage assetProof = assetProofs[assetKey];

        if (!assetProof.exists) revert UnknownAsset(assetCode);
        if (!assetProof.isActive) revert AssetAlreadyDecommissioned(assetCode);

        inspectionProofs[inspectionKey] = InspectionProof({
            inspectionCode: inspectionCode,
            assetCode: assetCode,
            recordHash: recordHash,
            condition: condition,
            recordedAt: block.timestamp,
            recordedBy: msg.sender,
            exists: true
        });

        emit InspectionRecorded(
            inspectionCode,
            assetCode,
            inspectionKey,
            recordHash,
            condition,
            msg.sender,
            block.timestamp
        );
    }

    /// @notice Reads an asset proof by asset code.
    /// @param assetCode The off-chain asset identifier.
    /// @return storedAssetCode The stored asset code.
    /// @return metadataHash The stored metadata hash.
    /// @return registeredAt The registration timestamp.
    /// @return registeredBy The registrar wallet.
    /// @return isActive True when the asset remains active.
    /// @return exists True when the asset proof exists.
    function getAsset(
        string calldata assetCode
    )
        external
        view
        returns (
            string memory storedAssetCode,
            bytes32 metadataHash,
            uint256 registeredAt,
            address registeredBy,
            bool isActive,
            bool exists
        )
    {
        _requireNonEmpty(assetCode, "assetCode");

        AssetProof storage assetProof = assetProofs[_identifierKey(assetCode)];
        if (!assetProof.exists) revert UnknownAsset(assetCode);

        return (
            assetProof.assetCode,
            assetProof.metadataHash,
            assetProof.registeredAt,
            assetProof.registeredBy,
            assetProof.isActive,
            assetProof.exists
        );
    }

    /// @notice Reads an inspection proof by inspection code.
    /// @param inspectionCode The off-chain inspection identifier.
    /// @return storedInspectionCode The stored inspection code.
    /// @return storedAssetCode The linked asset code.
    /// @return recordHash The stored SHA-256 record hash.
    /// @return condition The stored inspection condition or status.
    /// @return recordedAt The recording timestamp.
    /// @return recordedBy The technician wallet that recorded the proof.
    /// @return exists True when the inspection proof exists.
    function getInspection(
        string calldata inspectionCode
    )
        external
        view
        returns (
            string memory storedInspectionCode,
            string memory storedAssetCode,
            bytes32 recordHash,
            string memory condition,
            uint256 recordedAt,
            address recordedBy,
            bool exists
        )
    {
        _requireNonEmpty(inspectionCode, "inspectionCode");

        InspectionProof storage inspectionProof = inspectionProofs[
            _identifierKey(inspectionCode)
        ];
        if (!inspectionProof.exists) revert UnknownInspection(inspectionCode);

        return (
            inspectionProof.inspectionCode,
            inspectionProof.assetCode,
            inspectionProof.recordHash,
            inspectionProof.condition,
            inspectionProof.recordedAt,
            inspectionProof.recordedBy,
            inspectionProof.exists
        );
    }

    /// @notice Verifies whether a supplied hash matches the stored inspection proof.
    /// @param inspectionCode The off-chain inspection identifier.
    /// @param candidateHash The candidate bytes32 hash to compare against the stored proof.
    /// @return True when the stored inspection exists and the hashes match.
    function verifyInspection(
        string calldata inspectionCode,
        bytes32 candidateHash
    ) external view returns (bool) {
        _requireNonEmpty(inspectionCode, "inspectionCode");

        InspectionProof storage inspectionProof = inspectionProofs[
            _identifierKey(inspectionCode)
        ];

        return inspectionProof.exists && inspectionProof.recordHash == candidateHash;
    }

    function _identifierKey(string memory value) internal pure returns (bytes32) {
        return keccak256(bytes(value));
    }

    function _requireNonEmpty(string memory value, string memory fieldName) internal pure {
        if (bytes(value).length == 0) revert EmptyIdentifier(fieldName);
    }

    function _requireNonZeroHash(bytes32 value, string memory fieldName) internal pure {
        if (value == bytes32(0)) revert ZeroHash(fieldName);
    }
}
