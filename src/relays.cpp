#include "relays.h"

static bool fanState = false;
static bool lightState = false;

#ifdef UNIT_TEST
void Relays::init() {
    fanState = false;
    lightState = false;
}

void Relays::setFan(bool on) {
    fanState = on;
}

void Relays::setLight(bool on) {
    lightState = on;
}

bool Relays::isFanOn() {
    return fanState;
}

bool Relays::isLightOn() {
    return lightState;
}
#else
void Relays::init() {
    pinMode(PIN_RELAY_FAN, OUTPUT);
    pinMode(PIN_RELAY_LIGHT, OUTPUT);
    // Ensure relays start OFF during boot and reset
    setFan(false);
    setLight(false);
}

void Relays::setFan(bool on) {
    fanState = on;
    uint8_t level = RELAY_ACTIVE_LOW ? (on ? LOW : HIGH) : (on ? HIGH : LOW);
    digitalWrite(PIN_RELAY_FAN, level);
}

void Relays::setLight(bool on) {
    lightState = on;
    uint8_t level = RELAY_ACTIVE_LOW ? (on ? LOW : HIGH) : (on ? HIGH : LOW);
    digitalWrite(PIN_RELAY_LIGHT, level);
}

bool Relays::isFanOn() {
    return fanState;
}

bool Relays::isLightOn() {
    return lightState;
}
#endif
