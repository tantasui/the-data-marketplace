#[test_only]
module data_marketplace::marketplace_tests {
    use data_marketplace::marketplace::{Self, Marketplace, DataFeed, Subscription};
    use sui::test_scenario::{Self as ts, Scenario};
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::test_utils;
    use std::string;

    const PROVIDER: address = @0xA;
    const CONSUMER: address = @0xB;
    const ADMIN: address = @0xC;

    #[test]
    fun test_create_feed() {
        let mut scenario = ts::begin(PROVIDER);

        // Initialize marketplace
        {
            ts::next_tx(&mut scenario, ADMIN);
            marketplace::init_for_testing(ts::ctx(&mut scenario));
        };

        // Create a data feed
        {
            ts::next_tx(&mut scenario, PROVIDER);
            let mut marketplace = ts::take_shared<Marketplace>(&scenario);

            marketplace::create_feed(
                &mut marketplace,
                string::utf8(b"Weather Station #1"),
                string::utf8(b"Real-time weather data from Seattle"),
                string::utf8(b"Weather"),
                1000000000, // 1 SUI per epoch
                string::utf8(b"walrus_blob_123"),
                vector::empty(),
                ts::ctx(&mut scenario)
            );

            ts::return_shared(marketplace);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_subscribe_to_feed() {
        let mut scenario = ts::begin(PROVIDER);

        // Initialize marketplace
        {
            ts::next_tx(&mut scenario, ADMIN);
            marketplace::init_for_testing(ts::ctx(&mut scenario));
        };

        // Create a data feed
        {
            ts::next_tx(&mut scenario, PROVIDER);
            let mut marketplace = ts::take_shared<Marketplace>(&scenario);

            marketplace::create_feed(
                &mut marketplace,
                string::utf8(b"IoT Sensor #1"),
                string::utf8(b"Temperature and humidity data"),
                string::utf8(b"Environmental"),
                500000000, // 0.5 SUI per epoch
                string::utf8(b"walrus_blob_456"),
                vector::empty(),
                ts::ctx(&mut scenario)
            );

            ts::return_shared(marketplace);
        };

        // Subscribe to the feed
        {
            ts::next_tx(&mut scenario, CONSUMER);
            let mut marketplace = ts::take_shared<Marketplace>(&scenario);
            let mut feed = ts::take_shared<DataFeed>(&scenario);
            let payment = coin::mint_for_testing<SUI>(1000000000, ts::ctx(&mut scenario)); // 1 SUI

            marketplace::subscribe(
                &mut marketplace,
                &mut feed,
                payment,
                2, // 2 epochs
                ts::ctx(&mut scenario)
            );

            ts::return_shared(marketplace);
            ts::return_shared(feed);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = marketplace::EInsufficientPayment)]
    fun test_insufficient_payment() {
        let mut scenario = ts::begin(PROVIDER);

        // Initialize and create feed
        {
            ts::next_tx(&mut scenario, ADMIN);
            marketplace::init_for_testing(ts::ctx(&mut scenario));
        };

        {
            ts::next_tx(&mut scenario, PROVIDER);
            let mut marketplace = ts::take_shared<Marketplace>(&scenario);

            marketplace::create_feed(
                &mut marketplace,
                string::utf8(b"Premium Data"),
                string::utf8(b"High-quality data feed"),
                string::utf8(b"Premium"),
                1000000000, // 1 SUI per epoch
                string::utf8(b"walrus_blob_789"),
                vector::empty(),
                ts::ctx(&mut scenario)
            );

            ts::return_shared(marketplace);
        };

        // Try to subscribe with insufficient payment
        {
            ts::next_tx(&mut scenario, CONSUMER);
            let mut marketplace = ts::take_shared<Marketplace>(&scenario);
            let mut feed = ts::take_shared<DataFeed>(&scenario);
            let payment = coin::mint_for_testing<SUI>(500000000, ts::ctx(&mut scenario)); // Only 0.5 SUI

            marketplace::subscribe(
                &mut marketplace,
                &mut feed,
                payment,
                1, // 1 epoch (requires 1 SUI)
                ts::ctx(&mut scenario)
            );

            ts::return_shared(marketplace);
            ts::return_shared(feed);
        };

        ts::end(scenario);
    }
}
