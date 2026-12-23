#ifndef CONNECTIVITY_H
#define CONNECTIVITY_H

#include <Arduino.h>
#include "config.h"
#include "secrets.h"

class Connectivity {
public:
    static void init();
    static void update(unsigned long currentMillis);
    static bool isWifiConnected();
    static void sendBlynkTelemetry();
};

#endif // CONNECTIVITY_H
