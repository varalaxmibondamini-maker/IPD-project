#ifndef PEOPLE_COUNTER_H
#define PEOPLE_COUNTER_H

#include <Arduino.h>
#include "config.h"

enum CrossingState {
    IDLE,
    WAITING_FOR_B, // Beam A broke first (potential Entry)
    WAITING_FOR_A  // Beam B broke first (potential Exit)
};

class PeopleCounter {
public:
    static void init();
    static void update(unsigned long currentMillis);
    
    static int getCount();
    static void setCount(int count);
    static CrossingState getState();
    static unsigned long getStateStartTime();

private:
    static int personCount;
    static CrossingState crossingState;
    static unsigned long stateStartTime;
};

#endif // PEOPLE_COUNTER_H
