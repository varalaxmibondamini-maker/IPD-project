#ifndef RELAYS_H
#define RELAYS_H

#include <Arduino.h>
#include "config.h"

class Relays {
public:
    static void init();
    static void setFan(bool on);
    static void setLight(bool on);
    static bool isFanOn();
    static bool isLightOn();
};

#endif // RELAYS_H
