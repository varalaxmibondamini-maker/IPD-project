#include "status_led.h"

void StatusLed::init() {
#ifndef UNIT_TEST
    pinMode(PIN_STATUS_LED, OUTPUT);
    digitalWrite(PIN_STATUS_LED, LOW);
#endif
}

void StatusLed::update(unsigned long currentMillis, bool wifiConnected) {
#ifndef UNIT_TEST
    SystemMode mode = Controller::getMode();
    bool ledState = false;

    if (mode == MODE_AUTO) {
        // Slow blink: 1000ms interval
        unsigned long interval = 1000;
        ledState = (currentMillis % interval) < (interval / 2);
    } else if (mode == MODE_FORCE_ON) {
        // Fast blink: 300ms interval
        unsigned long interval = 300;
        ledState = (currentMillis % interval) < (interval / 2);
    } else if (mode == MODE_FORCE_OFF) {
        // Double blink pattern: 1000ms cycle
        unsigned long phase = currentMillis % 1000;
        ledState = (phase < 150) || (phase > 300 && phase < 450);
    }

    digitalWrite(PIN_STATUS_LED, ledState ? HIGH : LOW);
#endif
}
