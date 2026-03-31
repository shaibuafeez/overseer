module overseer_gate_extension::config;

use sui::dynamic_field as df;

#[error(code = 0)]
const ENoAlliedTribeConfig: vector<u8> = b"Missing allied tribe config";
#[error(code = 1)]
const ENoBountyConfig: vector<u8> = b"Missing bounty config";
#[error(code = 2)]
const EBountyTypeIdEmpty: vector<u8> = b"Bounty type id is empty";

public struct GateExtensionConfig has key {
    id: UID,
}

public struct AdminCap has key, store {
    id: UID,
}

public struct GateAuth has drop {}
public struct StorageAuth has drop {}

public struct AlliedTribeKey has copy, drop, store {}

public struct AlliedTribeConfig has copy, drop, store {
    tribe: u32,
    expiry_duration_ms: u64,
}

public struct BountyConfigKey has copy, drop, store {}

public struct BountyConfig has copy, drop, store {
    bounty_type_id: u64,
    expiry_duration_ms: u64,
}

fun init(ctx: &mut TxContext) {
    transfer::transfer(AdminCap { id: object::new(ctx) }, ctx.sender());
    transfer::share_object(GateExtensionConfig { id: object::new(ctx) });
}

public fun has_rule<K: copy + drop + store>(config: &GateExtensionConfig, key: K): bool {
    df::exists_(&config.id, key)
}

public fun borrow_rule<K: copy + drop + store, V: store>(
    config: &GateExtensionConfig,
    key: K,
): &V {
    df::borrow(&config.id, key)
}

public fun set_rule<K: copy + drop + store, V: store + drop>(
    config: &mut GateExtensionConfig,
    _: &AdminCap,
    key: K,
    value: V,
) {
    if (df::exists_(&config.id, copy key)) {
        let _old: V = df::remove(&mut config.id, copy key);
    };
    df::add(&mut config.id, key, value);
}

public fun allied_tribe(config: &GateExtensionConfig): u32 {
    assert!(has_rule(config, AlliedTribeKey {}), ENoAlliedTribeConfig);
    borrow_rule<AlliedTribeKey, AlliedTribeConfig>(config, AlliedTribeKey {}).tribe
}

public fun allied_expiry_duration_ms(config: &GateExtensionConfig): u64 {
    assert!(has_rule(config, AlliedTribeKey {}), ENoAlliedTribeConfig);
    borrow_rule<AlliedTribeKey, AlliedTribeConfig>(config, AlliedTribeKey {}).expiry_duration_ms
}

public fun set_allied_tribe(
    config: &mut GateExtensionConfig,
    admin_cap: &AdminCap,
    tribe: u32,
    expiry_duration_ms: u64,
) {
    set_rule<AlliedTribeKey, AlliedTribeConfig>(
        config,
        admin_cap,
        AlliedTribeKey {},
        AlliedTribeConfig { tribe, expiry_duration_ms },
    );
}

public fun bounty_type_id(config: &GateExtensionConfig): u64 {
    assert!(has_rule(config, BountyConfigKey {}), ENoBountyConfig);
    borrow_rule<BountyConfigKey, BountyConfig>(config, BountyConfigKey {}).bounty_type_id
}

public fun bounty_expiry_duration_ms(config: &GateExtensionConfig): u64 {
    assert!(has_rule(config, BountyConfigKey {}), ENoBountyConfig);
    borrow_rule<BountyConfigKey, BountyConfig>(config, BountyConfigKey {}).expiry_duration_ms
}

public fun set_bounty_rule(
    config: &mut GateExtensionConfig,
    admin_cap: &AdminCap,
    bounty_type_id: u64,
    expiry_duration_ms: u64,
) {
    assert!(bounty_type_id != 0, EBountyTypeIdEmpty);
    set_rule<BountyConfigKey, BountyConfig>(
        config,
        admin_cap,
        BountyConfigKey {},
        BountyConfig { bounty_type_id, expiry_duration_ms },
    );
}

public(package) fun gate_auth(): GateAuth {
    GateAuth {}
}

public(package) fun storage_auth(): StorageAuth {
    StorageAuth {}
}
