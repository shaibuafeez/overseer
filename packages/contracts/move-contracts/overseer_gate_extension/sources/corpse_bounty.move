module overseer_gate_extension::corpse_bounty;

use overseer_gate_extension::config::{Self, GateAuth, GateExtensionConfig, StorageAuth};
use sui::clock::Clock;
use world::{
    access::OwnerCap,
    character::Character,
    gate::{Self, Gate},
    storage_unit::{Self, StorageUnit}
};

#[error(code = 0)]
const ECorpseTypeMismatch: vector<u8> = b"Bounty item type mismatch";
#[error(code = 1)]
const EExpiryOverflow: vector<u8> = b"Permit expiry overflow";

public fun collect_bounty_and_issue_permit<T: key>(
    extension_config: &GateExtensionConfig,
    storage_unit: &mut StorageUnit,
    source_gate: &Gate,
    destination_gate: &Gate,
    character: &Character,
    player_inventory_owner_cap: &OwnerCap<T>,
    bounty_type_id: u64,
    quantity: u32,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let accepted_bounty_type_id = config::bounty_type_id(extension_config);
    assert!(bounty_type_id == accepted_bounty_type_id, ECorpseTypeMismatch);

    let bounty_item = storage_unit::withdraw_by_owner(
        storage_unit,
        character,
        player_inventory_owner_cap,
        bounty_type_id,
        quantity,
        ctx,
    );

    storage_unit::deposit_item<StorageAuth>(
        storage_unit,
        character,
        bounty_item,
        config::storage_auth(),
        ctx,
    );

    let expiry_duration_ms = config::bounty_expiry_duration_ms(extension_config);
    let timestamp_ms = clock.timestamp_ms();
    assert!(timestamp_ms <= (0xFFFFFFFFFFFFFFFFu64 - expiry_duration_ms), EExpiryOverflow);

    gate::issue_jump_permit<GateAuth>(
        source_gate,
        destination_gate,
        character,
        config::gate_auth(),
        timestamp_ms + expiry_duration_ms,
        ctx,
    );
}
