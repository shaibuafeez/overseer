module overseer_storage_extension::pricing_book;

use sui::{dynamic_field as df, event};
use world::{
    access::OwnerCap,
    character::Character,
    storage_unit::{Self, StorageUnit}
};

#[error(code = 0)]
const ENoPriceRule: vector<u8> = b"Missing price rule";
#[error(code = 1)]
const ERuleDisabled: vector<u8> = b"Price rule is disabled";
#[error(code = 2)]
const EInvalidRatio: vector<u8> = b"Invalid ratio";
#[error(code = 3)]
const EInvalidQuantity: vector<u8> = b"Input quantity must be positive";
#[error(code = 4)]
const EInexactQuantity: vector<u8> = b"Input quantity must match the configured ratio";
#[error(code = 5)]
const EQuantityOverflow: vector<u8> = b"Output quantity overflow";

public struct PricingBook has key {
    id: UID,
}

public struct AdminCap has key, store {
    id: UID,
}

public struct StorageAuth has drop {}

public struct PriceRuleKey has copy, drop, store {
    item_in_type_id: u64,
}

public struct PriceRule has copy, drop, store {
    item_out_type_id: u64,
    ratio_in: u32,
    ratio_out: u32,
    enabled: bool,
}

public struct PriceRuleUpdatedEvent has copy, drop {
    item_in_type_id: u64,
    item_out_type_id: u64,
    ratio_in: u32,
    ratio_out: u32,
    enabled: bool,
}

public struct SwapExecutedEvent has copy, drop {
    storage_unit_id: ID,
    item_in_type_id: u64,
    item_out_type_id: u64,
    quantity_in: u32,
    quantity_out: u32,
}

fun init(ctx: &mut TxContext) {
    transfer::transfer(AdminCap { id: object::new(ctx) }, ctx.sender());
    transfer::share_object(PricingBook { id: object::new(ctx) });
}

public fun has_price_rule(pricing_book: &PricingBook, item_in_type_id: u64): bool {
    df::exists_(&pricing_book.id, PriceRuleKey { item_in_type_id })
}

public fun price_rule(pricing_book: &PricingBook, item_in_type_id: u64): &PriceRule {
    assert!(has_price_rule(pricing_book, item_in_type_id), ENoPriceRule);
    df::borrow(&pricing_book.id, PriceRuleKey { item_in_type_id })
}

public fun set_price_rule(
    pricing_book: &mut PricingBook,
    _: &AdminCap,
    item_in_type_id: u64,
    item_out_type_id: u64,
    ratio_in: u32,
    ratio_out: u32,
    enabled: bool,
) {
    assert!(ratio_in > 0 && ratio_out > 0, EInvalidRatio);

    let key = PriceRuleKey { item_in_type_id };
    if (df::exists_(&pricing_book.id, key)) {
        let _old: PriceRule = df::remove(&mut pricing_book.id, key);
    };

    df::add(
        &mut pricing_book.id,
        PriceRuleKey { item_in_type_id },
        PriceRule {
            item_out_type_id,
            ratio_in,
            ratio_out,
            enabled,
        },
    );

    event::emit(PriceRuleUpdatedEvent {
        item_in_type_id,
        item_out_type_id,
        ratio_in,
        ratio_out,
        enabled,
    });
}

public fun disable_price_rule(
    pricing_book: &mut PricingBook,
    admin_cap: &AdminCap,
    item_in_type_id: u64,
) {
    let current = price_rule(pricing_book, item_in_type_id);
    set_price_rule(
        pricing_book,
        admin_cap,
        item_in_type_id,
        current.item_out_type_id,
        current.ratio_in,
        current.ratio_out,
        false,
    );
}

public fun quote_output(
    pricing_book: &PricingBook,
    item_in_type_id: u64,
    quantity_in: u32,
): u32 {
    let rule = price_rule(pricing_book, item_in_type_id);
    quote_from_rule(rule, quantity_in)
}

public fun execute_swap<T: key>(
    pricing_book: &PricingBook,
    storage_unit: &mut StorageUnit,
    owner_cap: &OwnerCap<T>,
    character: &Character,
    item_in_type_id: u64,
    quantity_in: u32,
    ctx: &mut TxContext,
) {
    let rule = price_rule(pricing_book, item_in_type_id);
    let quantity_out = quote_from_rule(rule, quantity_in);

    let payout = storage_unit::withdraw_item<StorageAuth>(
        storage_unit,
        character,
        storage_auth(),
        rule.item_out_type_id,
        quantity_out,
        ctx,
    );
    storage_unit::deposit_to_owned<StorageAuth>(
        storage_unit,
        character,
        payout,
        storage_auth(),
        ctx,
    );

    let payment = storage_unit::withdraw_by_owner(
        storage_unit,
        character,
        owner_cap,
        item_in_type_id,
        quantity_in,
        ctx,
    );
    storage_unit::deposit_item<StorageAuth>(
        storage_unit,
        character,
        payment,
        storage_auth(),
        ctx,
    );

    event::emit(SwapExecutedEvent {
        storage_unit_id: storage_unit::id(storage_unit),
        item_in_type_id,
        item_out_type_id: rule.item_out_type_id,
        quantity_in,
        quantity_out,
    });
}

fun quote_from_rule(rule: &PriceRule, quantity_in: u32): u32 {
    assert!(rule.enabled, ERuleDisabled);
    assert!(rule.ratio_in > 0 && rule.ratio_out > 0, EInvalidRatio);
    assert!(quantity_in > 0, EInvalidQuantity);

    let quantity_in_u64 = quantity_in as u64;
    let ratio_in_u64 = rule.ratio_in as u64;
    let ratio_out_u64 = rule.ratio_out as u64;

    assert!(quantity_in_u64 % ratio_in_u64 == 0, EInexactQuantity);
    let output_quantity = (quantity_in_u64 / ratio_in_u64) * ratio_out_u64;
    assert!(output_quantity <= 0xFFFFFFFFu64, EQuantityOverflow);
    output_quantity as u32
}

public(package) fun storage_auth(): StorageAuth {
    StorageAuth {}
}
