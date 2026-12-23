#include "simulation.h"
#include "sensors.h"
#include "people_counter.h"
#include "occupancy.h"
#include "controller.h"
#include "relays.h"
#include "energy_tracker.h"

unsigned long Simulation::simMillisOffset = 0;

void Simulation::init() {
    Serial.println("=== SIMULATION MODE ACTIVE ===");
    Serial.println("Commands: enter, exit, motion, dark, bright, tick <duration> (e.g. tick 5m), status");
}

void Simulation::update() {
    if (Serial.available() > 0) {
        String cmd = Serial.readStringUntil('\n');
        cmd.trim();
        if (cmd.length() > 0) {
            processCommand(cmd);
        }
    }
}

unsigned long Simulation::getSimulatedMillisOffset() {
    return simMillisOffset;
}

void Simulation::processCommand(String cmd) {
    Serial.print("SIM CMD > ");
    Serial.println(cmd);

    if (cmd == "enter") {
        // Simulate break beam A then B
        Sensors::setSimulatedIrA(true);
        delay(50);
        Sensors::setSimulatedIrA(false);
        Sensors::setSimulatedIrB(true);
        delay(50);
        Sensors::setSimulatedIrB(false);
        Serial.println("Simulated ENTRY crossing.");
    } else if (cmd == "exit") {
        // Simulate break beam B then A
        Sensors::setSimulatedIrB(true);
        delay(50);
        Sensors::setSimulatedIrB(false);
        Sensors::setSimulatedIrA(true);
        delay(50);
        Sensors::setSimulatedIrA(false);
        Serial.println("Simulated EXIT crossing.");
    } else if (cmd == "motion") {
        Sensors::setSimulatedMotion(true);
        Serial.println("Simulated PIR motion detected.");
    } else if (cmd == "dark") {
        Sensors::setSimulatedLdr(3000); // Dark
        Serial.println("Simulated DARK condition (LDR = 3000).");
    } else if (cmd == "bright") {
        Sensors::setSimulatedLdr(500); // Bright
        Serial.println("Simulated BRIGHT daylight condition (LDR = 500).");
    } else if (cmd.startsWith("tick")) {
        // e.g. "tick 5m", "tick 30s", "tick 1h"
        String arg = cmd.substring(5);
        arg.trim();
        unsigned long addMs = 0;
        if (arg.endsWith("s")) {
            addMs = arg.substring(0, arg.length() - 1).toInt() * 1000UL;
        } else if (arg.endsWith("m")) {
            addMs = arg.substring(0, arg.length() - 1).toInt() * 60UL * 1000UL;
        } else if (arg.endsWith("h")) {
            addMs = arg.substring(0, arg.length() - 1).toInt() * 3600UL * 1000UL;
        } else {
            addMs = arg.toInt() * 1000UL;
        }
        simMillisOffset += addMs;
        Serial.print("Advanced simulated time by: ");
        Serial.print(addMs);
        Serial.println(" ms.");
    } else if (cmd == "status") {
        Serial.println("--- SYSTEM STATUS ---");
        Serial.print("People Count: "); Serial.println(PeopleCounter::getCount());
        Serial.print("Occupied: "); Serial.println(Occupancy::isOccupied() ? "YES" : "NO");
        Serial.print("Mode: "); 
        SystemMode m = Controller::getMode();
        Serial.println(m == MODE_AUTO ? "AUTO" : (m == MODE_FORCE_ON ? "FORCE_ON" : "FORCE_OFF"));
        Serial.print("Fan ON: "); Serial.println(Relays::isFanOn() ? "YES" : "NO");
        Serial.print("Light ON: "); Serial.println(Relays::isLightOn() ? "YES" : "NO");
        Serial.print("LDR Value: "); Serial.println(Sensors::getLdrRaw());
        Serial.print("Is Dark: "); Serial.println(Sensors::isDark() ? "YES" : "NO");
        Serial.print("kWh Saved Today: "); Serial.println(EnergyTracker::getKwhSavedToday());
        Serial.print("kWh Saved Total: "); Serial.println(EnergyTracker::getKwhSavedTotal());
        Serial.println("---------------------");
    } else {
        Serial.println("Unknown command. Try: enter, exit, motion, dark, bright, tick <duration>, status");
    }
}
