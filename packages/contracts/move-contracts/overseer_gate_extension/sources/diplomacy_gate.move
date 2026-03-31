module overseer_gate_extension::diplomacy_gate;

use overseer_gate_extension::config::{Self, GateAuth, GateExtensionConfig};
use sui::clock::Clock;
use world::{
    character::{Self, Character},
    gate::{Self, Gate}
};

#[error(code = 0)]
const EWrongTribe: vector<u8> = b"Character does not match allied tribe";
#[error(code = 1)]
const EExpiryOverflow: vector<u8> = b"Permit expiry overflow";

public fun issue_jump_permit(
    extension_config: &GateExtensionConfig,
    source_gate: &Gate,
    destination_gate: &Gate,
    character: &Character,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let expected_tribe = config::allied_tribe(extension_config);
    assert!(character::tribe(character) == expected_tribe, EWrongTribe);

    let expiry_duration_ms = config::allied_expiry_duration_ms(extension_config);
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
