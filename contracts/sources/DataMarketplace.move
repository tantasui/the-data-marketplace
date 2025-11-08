/// DataMarketplace - Decentralized IoT Data Exchange Protocol
/// Handles encrypted data feeds, subscriptions, and automated payments on Sui blockchain
module data_marketplace::marketplace {
    use sui::object::{Self, UID, ID};
    use sui::transfer;
    use sui::tx_context::{Self, TxContext};
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::balance::{Self, Balance};
    use sui::table::{Self, Table};
    use sui::event;
    use std::string::String;
    use std::vector;

    // ===== Error Codes =====
    const EInsufficientPayment: u64 = 1;
    const ENotAuthorized: u64 = 2;
    const EInvalidSubscription: u64 = 3;
    const EFeedNotActive: u64 = 4;
    const EInvalidPrice: u64 = 5;

    // ===== Structs =====

    /// Main marketplace registry
    public struct Marketplace has key {
        id: UID,
        feeds: Table<ID, address>, // Feed ID -> Provider address
        total_feeds: u64,
        total_subscriptions: u64,
        platform_fee_bps: u64, // Platform fee in basis points (e.g., 250 = 2.5%)
        treasury: Balance<SUI>,
    }

    /// Data feed published by providers
    public struct DataFeed has key, store {
        id: UID,
        provider: address,
        name: String,
        description: String,
        category: String,
        price_per_epoch: u64, // Price in MIST (1 SUI = 10^9 MIST)
        walrus_blob_id: String, // Walrus storage blob ID for encrypted data
        encryption_key_hash: vector<u8>, // Hash of encryption key for verification
        is_active: bool,
        total_subscribers: u64,
        total_revenue: u64,
        reputation_score: u64, // 0-100
        created_at: u64,
        updated_at: u64,
    }

    /// Subscription to a data feed
    public struct Subscription has key, store {
        id: UID,
        feed_id: ID,
        subscriber: address,
        provider: address,
        expires_at: u64,
        is_active: bool,
        total_paid: u64,
        created_at: u64,
    }

    /// Provider profile
    public struct ProviderProfile has key, store {
        id: UID,
        provider: address,
        total_feeds: u64,
        total_revenue: u64,
        reputation_score: u64,
        feed_ids: vector<ID>,
    }

    /// Platform admin capability
    public struct AdminCap has key, store {
        id: UID,
    }

    // ===== Events =====

    public struct FeedCreated has copy, drop {
        feed_id: ID,
        provider: address,
        name: String,
        price_per_epoch: u64,
    }

    public struct SubscriptionCreated has copy, drop {
        subscription_id: ID,
        feed_id: ID,
        subscriber: address,
        expires_at: u64,
    }

    public struct PaymentProcessed has copy, drop {
        feed_id: ID,
        subscriber: address,
        amount: u64,
        platform_fee: u64,
    }

    public struct FeedUpdated has copy, drop {
        feed_id: ID,
        walrus_blob_id: String,
    }

    // ===== Initialization =====

    /// Initialize the marketplace (called once on deployment)
    fun init(ctx: &mut TxContext) {
        let marketplace = Marketplace {
            id: object::new(ctx),
            feeds: table::new(ctx),
            total_feeds: 0,
            total_subscriptions: 0,
            platform_fee_bps: 250, // 2.5% platform fee
            treasury: balance::zero(),
        };

        let admin_cap = AdminCap {
            id: object::new(ctx),
        };

        transfer::share_object(marketplace);
        transfer::transfer(admin_cap, tx_context::sender(ctx));
    }

    // ===== Provider Functions =====

    /// Create a new data feed
    public entry fun create_feed(
        marketplace: &mut Marketplace,
        name: String,
        description: String,
        category: String,
        price_per_epoch: u64,
        walrus_blob_id: String,
        encryption_key_hash: vector<u8>,
        ctx: &mut TxContext
    ) {
        assert!(price_per_epoch > 0, EInvalidPrice);

        let feed = DataFeed {
            id: object::new(ctx),
            provider: tx_context::sender(ctx),
            name,
            description,
            category,
            price_per_epoch,
            walrus_blob_id,
            encryption_key_hash,
            is_active: true,
            total_subscribers: 0,
            total_revenue: 0,
            reputation_score: 100, // Start with perfect score
            created_at: tx_context::epoch(ctx),
            updated_at: tx_context::epoch(ctx),
        };

        let feed_id = object::id(&feed);
        table::add(&mut marketplace.feeds, feed_id, tx_context::sender(ctx));
        marketplace.total_feeds = marketplace.total_feeds + 1;

        event::emit(FeedCreated {
            feed_id,
            provider: tx_context::sender(ctx),
            name: feed.name,
            price_per_epoch,
        });

        transfer::share_object(feed);
    }

    /// Update data feed with new encrypted data
    public entry fun update_feed(
        feed: &mut DataFeed,
        walrus_blob_id: String,
        ctx: &mut TxContext
    ) {
        assert!(feed.provider == tx_context::sender(ctx), ENotAuthorized);
        assert!(feed.is_active, EFeedNotActive);

        feed.walrus_blob_id = walrus_blob_id;
        feed.updated_at = tx_context::epoch(ctx);

        event::emit(FeedUpdated {
            feed_id: object::id(feed),
            walrus_blob_id,
        });
    }

    /// Deactivate a data feed
    public entry fun deactivate_feed(
        feed: &mut DataFeed,
        ctx: &mut TxContext
    ) {
        assert!(feed.provider == tx_context::sender(ctx), ENotAuthorized);
        feed.is_active = false;
    }

    /// Reactivate a data feed
    public entry fun activate_feed(
        feed: &mut DataFeed,
        ctx: &mut TxContext
    ) {
        assert!(feed.provider == tx_context::sender(ctx), ENotAuthorized);
        feed.is_active = true;
    }

    // ===== Consumer Functions =====

    /// Subscribe to a data feed
    public entry fun subscribe(
        marketplace: &mut Marketplace,
        feed: &mut DataFeed,
        payment: Coin<SUI>,
        duration_epochs: u64, // Number of epochs to subscribe for
        ctx: &mut TxContext
    ) {
        assert!(feed.is_active, EFeedNotActive);

        let total_price = feed.price_per_epoch * duration_epochs;
        let paid_amount = coin::value(&payment);
        assert!(paid_amount >= total_price, EInsufficientPayment);

        // Calculate platform fee
        let platform_fee = (total_price * marketplace.platform_fee_bps) / 10000;
        let provider_payment = total_price - platform_fee;

        // Split payment
        let payment_balance = coin::into_balance(payment);
        let platform_fee_balance = balance::split(&mut payment_balance, platform_fee);
        let provider_payment_coin = coin::from_balance(payment_balance, ctx);

        // Add platform fee to treasury
        balance::join(&mut marketplace.treasury, platform_fee_balance);

        // Transfer payment to provider
        transfer::public_transfer(provider_payment_coin, feed.provider);

        // Update feed stats
        feed.total_subscribers = feed.total_subscribers + 1;
        feed.total_revenue = feed.total_revenue + total_price;

        // Create subscription
        let subscription = Subscription {
            id: object::new(ctx),
            feed_id: object::id(feed),
            subscriber: tx_context::sender(ctx),
            provider: feed.provider,
            expires_at: tx_context::epoch(ctx) + duration_epochs,
            is_active: true,
            total_paid: total_price,
            created_at: tx_context::epoch(ctx),
        };

        let subscription_id = object::id(&subscription);
        marketplace.total_subscriptions = marketplace.total_subscriptions + 1;

        event::emit(SubscriptionCreated {
            subscription_id,
            feed_id: object::id(feed),
            subscriber: tx_context::sender(ctx),
            expires_at: subscription.expires_at,
        });

        event::emit(PaymentProcessed {
            feed_id: object::id(feed),
            subscriber: tx_context::sender(ctx),
            amount: total_price,
            platform_fee,
        });

        transfer::transfer(subscription, tx_context::sender(ctx));
    }

    /// Renew an existing subscription
    public entry fun renew_subscription(
        marketplace: &mut Marketplace,
        feed: &mut DataFeed,
        subscription: &mut Subscription,
        payment: Coin<SUI>,
        duration_epochs: u64,
        ctx: &mut TxContext
    ) {
        assert!(subscription.subscriber == tx_context::sender(ctx), ENotAuthorized);
        assert!(subscription.feed_id == object::id(feed), EInvalidSubscription);
        assert!(feed.is_active, EFeedNotActive);

        let total_price = feed.price_per_epoch * duration_epochs;
        let paid_amount = coin::value(&payment);
        assert!(paid_amount >= total_price, EInsufficientPayment);

        // Calculate platform fee
        let platform_fee = (total_price * marketplace.platform_fee_bps) / 10000;
        let provider_payment = total_price - platform_fee;

        // Split payment
        let payment_balance = coin::into_balance(payment);
        let platform_fee_balance = balance::split(&mut payment_balance, platform_fee);
        let provider_payment_coin = coin::from_balance(payment_balance, ctx);

        // Add platform fee to treasury
        balance::join(&mut marketplace.treasury, platform_fee_balance);

        // Transfer payment to provider
        transfer::public_transfer(provider_payment_coin, feed.provider);

        // Update subscription
        subscription.expires_at = subscription.expires_at + duration_epochs;
        subscription.total_paid = subscription.total_paid + total_price;

        // Update feed revenue
        feed.total_revenue = feed.total_revenue + total_price;

        event::emit(PaymentProcessed {
            feed_id: object::id(feed),
            subscriber: tx_context::sender(ctx),
            amount: total_price,
            platform_fee,
        });
    }

    // ===== Admin Functions =====

    /// Update platform fee (admin only)
    public entry fun update_platform_fee(
        _: &AdminCap,
        marketplace: &mut Marketplace,
        new_fee_bps: u64,
    ) {
        marketplace.platform_fee_bps = new_fee_bps;
    }

    /// Withdraw platform fees (admin only)
    public entry fun withdraw_fees(
        _: &AdminCap,
        marketplace: &mut Marketplace,
        amount: u64,
        ctx: &mut TxContext
    ) {
        let withdrawn = coin::take(&mut marketplace.treasury, amount, ctx);
        transfer::public_transfer(withdrawn, tx_context::sender(ctx));
    }

    // ===== View Functions =====

    /// Get feed details
    public fun get_feed_info(feed: &DataFeed): (address, String, u64, bool, u64) {
        (
            feed.provider,
            feed.name,
            feed.price_per_epoch,
            feed.is_active,
            feed.total_subscribers
        )
    }

    /// Get subscription details
    public fun get_subscription_info(subscription: &Subscription): (ID, address, u64, bool) {
        (
            subscription.feed_id,
            subscription.subscriber,
            subscription.expires_at,
            subscription.is_active
        )
    }

    /// Check if subscription is valid
    public fun is_subscription_valid(subscription: &Subscription, current_epoch: u64): bool {
        subscription.is_active && subscription.expires_at > current_epoch
    }

    // ===== Test Functions =====

    #[test_only]
    public fun init_for_testing(ctx: &mut TxContext) {
        init(ctx);
    }
}
