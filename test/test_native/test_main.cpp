#include <unity.h>
#include "config.h"
#include "people_counter.h"
#include "occupancy.h"
#include "controller.h"
#include "relays.h"
#include "sensors.h"
#include "energy_tracker.h"
#include "storage.h"

void setUp(void) {
    PeopleCounter::init();
    Occupancy::init();
    Controller::init();
    Relays::init();
    EnergyTracker::init();
}

void tearDown(void) {}

void test_people_counter_entry_exit(void) {
    unsigned long t = 1000;
    PeopleCounter::setCount(0);
    TEST_ASSERT_EQUAL(0, PeopleCounter::getCount());

    // Entry: A breaks, then B
    Sensors::setSimulatedIrA(true);
    PeopleCounter::update(t);
    TEST_ASSERT_EQUAL(WAITING_FOR_B, PeopleCounter::getState());

    Sensors::setSimulatedIrA(false);
    Sensors::setSimulatedIrB(true);
    PeopleCounter::update(t + 100);
    TEST_ASSERT_EQUAL(1, PeopleCounter::getCount());
    TEST_ASSERT_EQUAL(IDLE, PeopleCounter::getState());

    // Exit: B breaks, then A
    Sensors::setSimulatedIrB(false);
    Sensors::setSimulatedIrB(true);
    PeopleCounter::update(t + 200);
    TEST_ASSERT_EQUAL(WAITING_FOR_A, PeopleCounter::getState());

    Sensors::setSimulatedIrB(false);
    Sensors::setSimulatedIrA(true);
    PeopleCounter::update(t + 300);
    TEST_ASSERT_EQUAL(0, PeopleCounter::getCount());
}

void test_incomplete_crossing_timeout_and_floor(void) {
    unsigned long t = 1000;
    PeopleCounter::setCount(0);

    // Floor check: exit when count is 0
    Sensors::setSimulatedIrB(true);
    PeopleCounter::update(t);
    Sensors::setSimulatedIrB(false);
    Sensors::setSimulatedIrA(true);
    PeopleCounter::update(t + 100);
    TEST_ASSERT_EQUAL(0, PeopleCounter::getCount());

    // Incomplete crossing timeout (> 2000ms)
    Sensors::setSimulatedIrA(true);
    PeopleCounter::update(t + 200);
    TEST_ASSERT_EQUAL(WAITING_FOR_B, PeopleCounter::getState());

    // Advance time past CROSSING_TIMEOUT_MS (2000ms)
    PeopleCounter::update(t + 2500UL);
    TEST_ASSERT_EQUAL(IDLE, PeopleCounter::getState());
}

void test_occupancy_and_safety_timeout(void) {
    unsigned long t = 1000;
    PeopleCounter::setCount(1);
    Occupancy::update(t);
    TEST_ASSERT_TRUE(Occupancy::isOccupied());

    // Safety timeout: count > 0 with no PIR for 30 minutes resets count
    unsigned long thirtyMins = t + SAFETY_RESET_TIMEOUT_MS + 1000UL;
    Occupancy::update(thirtyMins);
    TEST_ASSERT_EQUAL(0, PeopleCounter::getCount());
}

void test_ldr_hysteresis_and_lighting(void) {
    // Threshold is 2000, hysteresis 200
    Sensors::setSimulatedLdr(1000);
    TEST_ASSERT_FALSE(Sensors::isDark());

    // Rises above 2200 -> dark
    Sensors::setSimulatedLdr(2300);
    TEST_ASSERT_TRUE(Sensors::isDark());

    // Within hysteresis band -> remains dark
    Sensors::setSimulatedLdr(2100);
    TEST_ASSERT_TRUE(Sensors::isDark());

    // Drops below 1800 -> bright
    Sensors::setSimulatedLdr(1500);
    TEST_ASSERT_FALSE(Sensors::isDark());
}

void test_mode_cycling_and_override_timeout(void) {
    unsigned long t = 1000;
    TEST_ASSERT_EQUAL(MODE_AUTO, Controller::getMode());

    Controller::cycleMode(); // FORCE_ON
    TEST_ASSERT_EQUAL(MODE_FORCE_ON, Controller::getMode());

    Controller::cycleMode(); // FORCE_OFF
    TEST_ASSERT_EQUAL(MODE_FORCE_OFF, Controller::getMode());

    Controller::cycleMode(); // AUTO
    TEST_ASSERT_EQUAL(MODE_AUTO, Controller::getMode());

    // Override timeout test
    Controller::setMode(MODE_FORCE_ON);
    unsigned long future = t + MAX_OVERRIDE_DURATION_MS + 1000UL;
    Controller::update(future);
    TEST_ASSERT_EQUAL(MODE_AUTO, Controller::getMode());
}

void test_energy_calculation_and_persistence(void) {
    EnergyStats stats = {0, 0, 0, 0};
    Storage::resetStats();
    Storage::loadStats(stats);
    TEST_ASSERT_FLOAT_WITHIN(0.001, 0.0f, stats.kwhSavedTotal);

    // Simulate 1 hour of vacant time with fan and light OFF (75W + 100W = 175W)
    unsigned long oneHourMs = 3600UL * 1000UL;
    EnergyTracker::update(oneHourMs, true, false, false);

    TEST_ASSERT_FLOAT_WITHIN(0.001, 0.175f, EnergyTracker::getKwhSavedTotal());

    // Persistence round-trip
    EnergyTracker::persistNow();
    EnergyStats loadedStats;
    Storage::loadStats(loadedStats);
    TEST_ASSERT_FLOAT_WITHIN(0.001, 0.175f, loadedStats.kwhSavedTotal);
}

int main(int argc, char **argv) {
    UNITY_BEGIN();
    RUN_TEST(test_people_counter_entry_exit);
    RUN_TEST(test_incomplete_crossing_timeout_and_floor);
    RUN_TEST(test_occupancy_and_safety_timeout);
    RUN_TEST(test_ldr_hysteresis_and_lighting);
    RUN_TEST(test_mode_cycling_and_override_timeout);
    RUN_TEST(test_energy_calculation_and_persistence);
    return UNITY_END();
}
