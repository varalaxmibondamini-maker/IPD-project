#include "storage.h"

#ifdef UNIT_TEST
static EnergyStats mockStats = {0.0f, 0.0f, 0.0f, 0};
void Storage::init() {}
void Storage::loadStats(EnergyStats &stats) { stats = mockStats; }
void Storage::saveStats(const EnergyStats &stats) { mockStats = stats; }
void Storage::resetStats() { mockStats = {0.0f, 0.0f, 0.0f, 0}; }
#else
#include <Preferences.h>

static Preferences preferences;

void Storage::init() {
    preferences.begin("energy_saver", false);
}

void Storage::loadStats(EnergyStats &stats) {
    stats.kwhSavedTotal = preferences.getFloat("kwh_total", 0.0f);
    stats.costSavedTotal = preferences.getFloat("cost_total", 0.0f);
    stats.kwhSavedToday = preferences.getFloat("kwh_today", 0.0f);
    stats.totalRuntimeSec = preferences.getUInt("runtime_sec", 0);
}

void Storage::saveStats(const EnergyStats &stats) {
    preferences.putFloat("kwh_total", stats.kwhSavedTotal);
    preferences.putFloat("cost_total", stats.costSavedTotal);
    preferences.putFloat("kwh_today", stats.kwhSavedToday);
    preferences.putUInt("runtime_sec", stats.totalRuntimeSec);
}

void Storage::resetStats() {
    preferences.clear();
}
#endif
