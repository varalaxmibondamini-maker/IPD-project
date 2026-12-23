#ifndef STORAGE_H
#define STORAGE_H

#include <Arduino.h>

struct EnergyStats {
    float kwhSavedTotal;
    float costSavedTotal;
    float kwhSavedToday;
    uint32_t totalRuntimeSec;
};

class Storage {
public:
    static void init();
    static void loadStats(EnergyStats &stats);
    static void saveStats(const EnergyStats &stats);
    static void resetStats();
};

#endif // STORAGE_H
