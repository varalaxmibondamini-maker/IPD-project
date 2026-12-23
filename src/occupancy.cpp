#include "occupancy.h"
#include "sensors.h"
#include "people_counter.h"

bool Occupancy::occupiedState = false;
unsigned long Occupancy::lastPirActiveMillis = 0;
unsigned long Occupancy::countNonZeroStartTime = 0;

void Occupancy::init() {
    occupiedState = false;
    lastPirActiveMillis = 0;
    countNonZeroStartTime = 0;
}

void Occupancy::update(unsigned long currentMillis) {
    if (Sensors::isMotionActive()) {
        lastPirActiveMillis = currentMillis;
    }

    int count = PeopleCounter::getCount();

    // Safety timeout: if count > 0 but no PIR activity for 30 minutes, reset count to 0
    if (count > 0) {
        if (countNonZeroStartTime == 0) {
            countNonZeroStartTime = currentMillis;
        } else {
            if ((currentMillis - countNonZeroStartTime) >= SAFETY_RESET_TIMEOUT_MS) {
                // Also check if PIR hasn't been active in that window
                if ((currentMillis - lastPirActiveMillis) >= SAFETY_RESET_TIMEOUT_MS) {
                    PeopleCounter::setCount(0);
                    count = 0;
                    countNonZeroStartTime = 0;
                }
            }
        }
    } else {
        countNonZeroStartTime = 0;
    }

    // Occupied if count > 0 OR PIR active within last 60 seconds
    bool pirRecent = (currentMillis - lastPirActiveMillis) <= PIR_ACTIVE_WINDOW_MS;
    occupiedState = (count > 0) || pirRecent;
}

bool Occupancy::isOccupied() {
    return occupiedState;
}

unsigned long Occupancy::getLastPirTime() {
    return lastPirActiveMillis;
}
