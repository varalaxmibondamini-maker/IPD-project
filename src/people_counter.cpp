#include "people_counter.h"
#include "sensors.h"

int PeopleCounter::personCount = 0;
CrossingState PeopleCounter::crossingState = IDLE;
unsigned long PeopleCounter::stateStartTime = 0;

void PeopleCounter::init() {
    personCount = 0;
    crossingState = IDLE;
    stateStartTime = 0;
}

void PeopleCounter::update(unsigned long currentMillis) {
    bool aBreak = Sensors::isIrABreak();
    bool bBreak = Sensors::isIrBBreak();

    switch (crossingState) {
        case IDLE:
            if (aBreak && !bBreak) {
                crossingState = WAITING_FOR_B;
                stateStartTime = currentMillis;
            } else if (bBreak && !aBreak) {
                crossingState = WAITING_FOR_A;
                stateStartTime = currentMillis;
            }
            break;

        case WAITING_FOR_B:
            // Check timeout for incomplete crossing
            if ((currentMillis - stateStartTime) > CROSSING_TIMEOUT_MS) {
                crossingState = IDLE;
                break;
            }
            // If B breaks now, entry confirmed
            if (bBreak) {
                if (personCount < MAX_PEOPLE_CAPACITY) {
                    personCount++;
                }
                crossingState = IDLE;
            }
            break;

        case WAITING_FOR_A:
            // Check timeout for incomplete crossing
            if ((currentMillis - stateStartTime) > CROSSING_TIMEOUT_MS) {
                crossingState = IDLE;
                break;
            }
            // If A breaks now, exit confirmed
            if (aBreak) {
                if (personCount > 0) {
                    personCount--;
                }
                crossingState = IDLE;
            }
            break;
    }
}

int PeopleCounter::getCount() {
    return personCount;
}

void PeopleCounter::setCount(int count) {
    if (count < 0) personCount = 0;
    else if (count > MAX_PEOPLE_CAPACITY) personCount = MAX_PEOPLE_CAPACITY;
    else personCount = count;
}

CrossingState PeopleCounter::getState() {
    return crossingState;
}

unsigned long PeopleCounter::getStateStartTime() {
    return stateStartTime;
}
