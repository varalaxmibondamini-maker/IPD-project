#ifndef ENERGY_TRACKER_H
#define ENERGY_TRACKER_H

#include <Arduino.h>
#include "config.h"
#include "storage.h"

class EnergyTracker {
public:
    static void init();
    static void update(unsigned long deltaTimeMs, bool roomVacant, bool fanOn, bool lightOn);
    
    static float getKwhSavedTotal();
    static float getCostSavedTotal();
    static float getKwhSavedToday();
    static float getHoursOffToday();
    static uint32_t getTotalRuntimeSec();

    static void setTariff(float tariff);
    static void setFanWatts(float watts);
    static void setLightWatts(float watts);

    static void persistNow();

private:
    static EnergyStats stats;
    static float fanWatts;
    static float lightWatts;
    static float tariffPerKwh;
    
    static unsigned long lastSaveMillis;
    static float hoursOffVacantAccumulator;
};

#endif // ENERGY_TRACKER_H
