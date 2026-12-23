#ifndef STATUS_LED_H
#define STATUS_LED_H

#include <Arduino.h>
#include "config.h"
#include "controller.h"

class StatusLed {
public:
    static void init();
    static void update(unsigned long currentMillis, bool wifiConnected);
};

#endif // STATUS_LED_H
