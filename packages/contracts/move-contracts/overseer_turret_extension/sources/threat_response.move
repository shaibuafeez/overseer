module overseer_turret_extension::threat_response;

use sui::{bcs, event};
use world::{
    character::{Self, Character},
    turret::{Self, OnlineReceipt, ReturnTargetPriorityList, Turret}
};

#[error(code = 0)]
const EInvalidOnlineReceipt: vector<u8> = b"Invalid online receipt";

const ENTERED_BONUS: u64 = 1_000;
const STARTED_ATTACK_BONUS: u64 = 10_000;
const STOPPED_ATTACK_BONUS: u64 = 250;
const AGGRESSOR_BONUS: u64 = 5_000;
const LOW_HP_BONUS: u64 = 2_000;
const REASON_ENTERED: u8 = 1;
const REASON_STARTED_ATTACK: u8 = 2;
const REASON_STOPPED_ATTACK: u8 = 3;

const TURRET_AUTOCANNON: u64 = 92402;
const TURRET_PLASMA: u64 = 92403;
const TURRET_HOWITZER: u64 = 92484;

const GROUP_SHUTTLE: u64 = 31;
const GROUP_CORVETTE: u64 = 237;
const GROUP_FRIGATE: u64 = 25;
const GROUP_DESTROYER: u64 = 420;
const GROUP_CRUISER: u64 = 26;
const GROUP_BATTLECRUISER: u64 = 419;

public struct TurretAuth has drop {}

public struct ParsedCandidate has copy, drop {
    item_id: u64,
    group_id: u64,
    character_tribe: u32,
    hp_ratio: u64,
    shield_ratio: u64,
    armor_ratio: u64,
    is_aggressor: bool,
    priority_weight: u64,
    behaviour_change: u8,
}

public struct PriorityListUpdatedEvent has copy, drop {
    turret_id: ID,
    entry_count: u64,
}

public fun get_target_priority_list(
    turret_obj: &Turret,
    owner_character: &Character,
    target_candidate_list: vector<u8>,
    receipt: OnlineReceipt,
): vector<u8> {
    assert!(turret::turret_id(&receipt) == turret::id(turret_obj), EInvalidOnlineReceipt);

    let owner_tribe = character::tribe(owner_character);
    let candidates = unpack_candidate_list(target_candidate_list);
    let mut return_list = vector::empty<ReturnTargetPriorityList>();

    let mut index = 0;
    let count = vector::length(&candidates);
    while (index < count) {
        let candidate = vector::borrow(&candidates, index);
        if (!is_friendly(candidate, owner_tribe)) {
            let weight = score_candidate(turret::type_id(turret_obj), candidate);
            vector::push_back(
                &mut return_list,
                turret::new_return_target_priority_list(candidate.item_id, weight),
            );
        };
        index = index + 1;
    };

    let encoded = bcs::to_bytes(&return_list);
    turret::destroy_online_receipt(receipt, TurretAuth {});
    event::emit(PriorityListUpdatedEvent {
        turret_id: turret::id(turret_obj),
        entry_count: vector::length(&return_list),
    });
    encoded
}

fun unpack_candidate_list(candidate_list_bytes: vector<u8>): vector<ParsedCandidate> {
    if (vector::length(&candidate_list_bytes) == 0) {
        return vector::empty()
    };
    let mut bcs_data = bcs::new(candidate_list_bytes);
    bcs_data.peel_vec!(|candidate| peel_candidate_from_bcs(candidate))
}

fun peel_candidate_from_bcs(bcs_data: &mut bcs::BCS): ParsedCandidate {
    let item_id = bcs_data.peel_u64();
    let _ = bcs_data.peel_u64();
    let group_id = bcs_data.peel_u64();
    let _ = bcs_data.peel_u32();
    let character_tribe = bcs_data.peel_u32();
    let hp_ratio = bcs_data.peel_u64();
    let shield_ratio = bcs_data.peel_u64();
    let armor_ratio = bcs_data.peel_u64();
    let is_aggressor = bcs_data.peel_bool();
    let priority_weight = bcs_data.peel_u64();
    let behaviour_change = bcs_data.peel_u8();

    ParsedCandidate {
        item_id,
        group_id,
        character_tribe,
        hp_ratio,
        shield_ratio,
        armor_ratio,
        is_aggressor,
        priority_weight,
        behaviour_change,
    }
}

fun is_friendly(candidate: &ParsedCandidate, owner_tribe: u32): bool {
    let candidate_tribe = candidate.character_tribe;
    candidate_tribe != 0 && candidate_tribe == owner_tribe
}

fun score_candidate(turret_type_id: u64, candidate: &ParsedCandidate): u64 {
    let health_pressure = 300 - candidate.hp_ratio - candidate.shield_ratio - candidate.armor_ratio;
    let behaviour_bonus = if (candidate.behaviour_change == REASON_STARTED_ATTACK) {
        STARTED_ATTACK_BONUS
    } else if (candidate.behaviour_change == REASON_ENTERED) {
        ENTERED_BONUS
    } else if (candidate.behaviour_change == REASON_STOPPED_ATTACK) {
        STOPPED_ATTACK_BONUS
    } else {
        0
    };
    let aggressor_bonus = if (candidate.is_aggressor) AGGRESSOR_BONUS else 0;
    let low_hp_bonus = if (candidate.hp_ratio < 40) LOW_HP_BONUS else 0;

    candidate.priority_weight +
        health_pressure +
        behaviour_bonus +
        aggressor_bonus +
        low_hp_bonus +
        specialization_bonus(turret_type_id, candidate.group_id)
}

fun specialization_bonus(turret_type_id: u64, target_group_id: u64): u64 {
    if (turret_type_id == TURRET_AUTOCANNON &&
        (target_group_id == GROUP_SHUTTLE || target_group_id == GROUP_CORVETTE)) {
        return 1_500
    };
    if (turret_type_id == TURRET_PLASMA &&
        (target_group_id == GROUP_FRIGATE || target_group_id == GROUP_DESTROYER)) {
        return 1_500
    };
    if (turret_type_id == TURRET_HOWITZER &&
        (target_group_id == GROUP_CRUISER || target_group_id == GROUP_BATTLECRUISER)) {
        return 1_500
    };
    0
}
