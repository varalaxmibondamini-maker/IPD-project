#ifndef OCCUPANCY_H
#define OCCUPANCY_H

#include <Arduino.h>
#include "config.h"

class Occupancy {
public:
    static void init();
    static void update(unsigned long currentMillis);
    
    static bool isOccupied();
    static unsigned long getLastPirTime();

private:
    static bool occupiedState;
    static unsigned long lastPirActiveMillis;
    static unsigned long countNonZeroStartTime;
};

#endif // OCCUPANCY_H
