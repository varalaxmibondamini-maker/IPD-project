#include "energy_tracker.h"

EnergyStats EnergyTracker::stats = {0.0f, 0.0f, 0.0f, 0};
float EnergyTracker::fanWatts = DEFAULT_FAN_WATTS;
float EnergyTracker::lightWatts = DEFAULT_LIGHT_WATTS;
float EnergyTracker::tariffPerKwh = DEFAULT_TARIFF_PER_KWH;

unsigned long EnergyTracker::lastSaveMillis = 0;
float EnergyTracker::hoursOffVacantAccumulator = 0.0f;

void EnergyTracker::init() {
    Storage::init();
    Storage::loadStats(stats);
    lastSaveMillis = millis();
    hoursOffVacantAccumulator = 0.0f;
}

void EnergyTracker::update(unsigned long deltaTimeMs, bool roomVacant, bool fanOn, bool lightOn) {
    if (deltaTimeMs == 0) return;

    stats.totalRuntimeSec += (deltaTimeMs / 1000UL);

    float hoursElapsed = (float)deltaTimeMs / 3600000.0f;

    if (roomVacant) {
        float vacantKwhDelta = 0.0f;
        if (!fanOn) {
            vacantKwhDelta += (fanWatts * hoursElapsed) / 1000.0f;
            hoursOffVacantAccumulator += hoursElapsed;
        }
        if (!lightOn) {
            vacantKwhDelta += (lightWatts * hoursElapsed) / 1000.0f;
            hoursOffVacantAccumulator += hoursElapsed;
        }

        stats.kwhSavedToday += vacantKwhDelta;
        stats.kwhSavedTotal += vacantKwhDelta;
        stats.costSavedTotal = stats.kwhSavedTotal * tariffPerKwh;
    }

    // Periodic NVS save every 5 minutes
    if ((millis() - lastSaveMillis) >= NVS_SAVE_INTERVAL_MS) {
        persistNow();
    }
}

float EnergyTracker::getKwhSavedTotal() {
    return stats.kwhSavedTotal;
}

float EnergyTracker::getCostSavedTotal() {
    return stats.costSavedTotal;
}

float EnergyTracker::getKwhSavedToday() {
    return stats.kwhSavedToday;
}

float EnergyTracker::getHoursOffToday() {
    return hoursOffVacantAccumulator;
}

uint32_t EnergyTracker::getTotalRuntimeSec() {
    return stats.totalRuntimeSec;
}

void EnergyTracker::setTariff(float tariff) {
    tariffPerKwh = tariff;
}

void EnergyTracker::setFanWatts(float watts) {
    fanWatts = watts;
}

void EnergyTracker::setLightWatts(float watts) {
    lightWatts = watts;
}

void EnergyTracker::persistNow() {
    Storage::saveStats(stats);
    lastSaveMillis = millis();
}
