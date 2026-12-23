#ifndef SENSORS_H
#define SENSORS_H

#include <Arduino.h>
#include "config.h"

class Sensors {
public:
    static void init();
    static void update(); // Call in loop to sample and debounce inputs

    // Debounced digital states
    static bool isIrABreak(); // true when beam is broken
    static bool isIrBBreak();
    static bool isMotionActive();
    static bool isButtonPressed(); // Returns true on a fresh button press (edge detection)

    // Analog LDR reading (0 - 4095)
    static uint16_t getLdrRaw();
    static bool isDark(); // Evaluated with hysteresis

    // Simulation / Test hooks (always available for interactive demo & testing)
    static void setSimulatedIrA(bool broken);
    static void setSimulatedIrB(bool broken);
    static void setSimulatedMotion(bool motion);
    static void setSimulatedButton(bool pressed);
    static void setSimulatedLdr(uint16_t val);
};

#endif // SENSORS_H
