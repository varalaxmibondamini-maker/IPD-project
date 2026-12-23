#include "controller.h"
#include "sensors.h"
#include "occupancy.h"
#include "relays.h"
#include "energy_tracker.h"

SystemMode Controller::currentMode = MODE_AUTO;
unsigned long Controller::modeStartTime = 0;
unsigned long Controller::vacancyTimeoutMs = DEFAULT_VACANCY_TIMEOUT_MS;
unsigned long Controller::vacantSinceMillis = 0;
bool Controller::wasOccupied = false;
String Controller::lastEventLog = "System Initialized";

void Controller::init() {
    currentMode = MODE_AUTO;
    modeStartTime = millis();
    vacancyTimeoutMs = DEFAULT_VACANCY_TIMEOUT_MS;
    vacantSinceMillis = 0;
    wasOccupied = false;
    lastEventLog = "System Started";
}

void Controller::update(unsigned long currentMillis) {
    // 1. Check manual button press
    if (Sensors::isButtonPressed()) {
        cycleMode();
    }

    // 2. Check override expiration (revert to AUTO after 2 hours)
    if (currentMode != MODE_AUTO) {
        if ((currentMillis - modeStartTime) >= MAX_OVERRIDE_DURATION_MS) {
            setMode(MODE_AUTO);
            logEvent("Override expired: reverted to AUTO");
        }
    }

    // 3. Occupancy & Vacancy tracking
    bool occupied = Occupancy::isOccupied();
    if (occupied) {
        if (!wasOccupied) {
            wasOccupied = true;
            vacantSinceMillis = 0;
            logEvent("Room occupied");
        }
    } else {
        if (wasOccupied) {
            wasOccupied = false;
            vacantSinceMillis = currentMillis;
            logEvent("Room became vacant");
        }
    }

    // 4. Control Logic per Mode
    bool fanDesired = false;
    bool lightDesired = false;

    if (currentMode == MODE_FORCE_ON) {
        fanDesired = true;
        lightDesired = true;
    } else if (currentMode == MODE_FORCE_OFF) {
        fanDesired = false;
        lightDesired = false;
    } else {
        // AUTO Mode
        if (occupied) {
            fanDesired = true;
            lightDesired = Sensors::isDark();
        } else {
            // Vacant: check timeout
            if (vacantSinceMillis > 0 && (currentMillis - vacantSinceMillis) >= vacancyTimeoutMs) {
                fanDesired = false;
                lightDesired = false;
            } else {
                fanDesired = true;
                lightDesired = Sensors::isDark();
            }
        }
    }

    // Apply to relays
    Relays::setFan(fanDesired);
    Relays::setLight(lightDesired);
}

SystemMode Controller::getMode() {
    return currentMode;
}

void Controller::setMode(SystemMode mode) {
    if (currentMode != mode) {
        currentMode = mode;
        modeStartTime = millis();
        if (mode == MODE_AUTO) logEvent("Mode: AUTO");
        else if (mode == MODE_FORCE_ON) logEvent("Mode: FORCE_ON");
        else if (mode == MODE_FORCE_OFF) logEvent("Mode: FORCE_OFF");
    }
}

void Controller::cycleMode() {
    if (currentMode == MODE_AUTO) {
        setMode(MODE_FORCE_ON);
    } else if (currentMode == MODE_FORCE_ON) {
        setMode(MODE_FORCE_OFF);
    } else {
        setMode(MODE_AUTO);
    }
}

unsigned long Controller::getVacancyTimeoutMs() {
    return vacancyTimeoutMs;
}

void Controller::setVacancyTimeoutMs(unsigned long ms) {
    vacancyTimeoutMs = ms;
    String msg = "Vacancy timeout set to " + String(ms / 60000UL) + " min";
    logEvent(msg);
}

bool Controller::isRoomVacantForTimeout() {
    if (Occupancy::isOccupied()) return false;
    if (vacantSinceMillis == 0) return false;
    return (millis() - vacantSinceMillis) >= vacancyTimeoutMs;
}

String Controller::getEventLog() {
    return lastEventLog;
}

void Controller::clearEventLog() {
    lastEventLog = "";
}

void Controller::logEvent(String event) {
    lastEventLog = event;
}
