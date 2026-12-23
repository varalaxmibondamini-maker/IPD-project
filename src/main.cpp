#include <Arduino.h>
#include "config.h"
#include "storage.h"
#include "relays.h"
#include "sensors.h"
#include "people_counter.h"
#include "occupancy.h"
#include "controller.h"
#include "energy_tracker.h"
#include "status_led.h"
#include "connectivity.h"
#include "simulation.h"

unsigned long lastLoopMillis = 0;
unsigned long lastBlynkSyncMillis = 0;

void setup() {
    Serial.begin(115200);
    delay(1000);
    Serial.println("\n[Classroom Energy Saver] Initializing...");

    Relays::init();
    Sensors::init();
    PeopleCounter::init();
    Occupancy::init();
    Controller::init();
    EnergyTracker::init();
    StatusLed::init();
    Connectivity::init();

#if defined(SIMULATION) || defined(UNIT_TEST)
    Simulation::init();
#endif

    lastLoopMillis = millis();
    Serial.println("[Classroom Energy Saver] Ready.");
}

void loop() {
    unsigned long realMillis = millis();
#if defined(SIMULATION) || defined(UNIT_TEST)
    unsigned long currentMillis = realMillis + Simulation::getSimulatedMillisOffset();
    Simulation::update();
#else
    unsigned long currentMillis = realMillis;
#endif

    unsigned long deltaTime = currentMillis - lastLoopMillis;
    lastLoopMillis = currentMillis;

    // Update modules non-blockingly
    Sensors::update();
    PeopleCounter::update(currentMillis);
    Occupancy::update(currentMillis);
    Controller::update(currentMillis);
    
    bool roomVacant = !Occupancy::isOccupied();
    EnergyTracker::update(deltaTime, roomVacant, Relays::isFanOn(), Relays::isLightOn());

    StatusLed::update(currentMillis, Connectivity::isWifiConnected());
    Connectivity::update(currentMillis);

    // Sync Blynk every 1 second
    if ((currentMillis - lastBlynkSyncMillis) >= 1000UL) {
        lastBlynkSyncMillis = currentMillis;
        Connectivity::sendBlynkTelemetry();
    }

    // Small yield for RTOS
    delay(10);
}
