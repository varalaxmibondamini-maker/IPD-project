#include "sensors.h"

static bool simIrABroken = false;
static bool simIrBBroken = false;
static bool simMotion = false;
static bool simButtonPressed = false;
static uint16_t simLdrValue = 1000;

static bool lastButtonReading = HIGH;
static bool buttonPressedEvent = false;
static unsigned long lastDebounceTimeButton = 0;

static bool currentDarkState = false;

void Sensors::init() {
#ifndef UNIT_TEST
    pinMode(PIN_IR_A, INPUT); // External pull-up
    pinMode(PIN_IR_B, INPUT); // External pull-up
    pinMode(PIN_PIR, INPUT);
    pinMode(PIN_LDR, INPUT);
    pinMode(PIN_BUTTON, INPUT_PULLUP);
#endif
}

void Sensors::update() {
#ifndef UNIT_TEST
    // Button edge detection with debounce
    int reading = digitalRead(PIN_BUTTON);
    if (reading != lastButtonReading) {
        lastDebounceTimeButton = millis();
    }
    if ((millis() - lastDebounceTimeButton) > DEBOUNCE_DELAY_MS) {
        if (reading == LOW && lastButtonReading == HIGH) {
            buttonPressedEvent = true;
        }
    }
    lastButtonReading = reading;
#endif
}

bool Sensors::isIrABreak() {
#if defined(UNIT_TEST) || defined(SIMULATION)
    return simIrABroken;
#else
    // If simulation flag not forced but helper called, we can support fallback or check digitalRead
    // To allow serial simulation mode on real hardware without rebuilding with -DSIMULATION, 
    // we can return simIrABroken if it was recently set or if digitalRead is default.
    // Let's combine digitalRead and sim state:
    bool hw = (digitalRead(PIN_IR_A) == LOW);
    return hw || simIrABroken;
#endif
}

bool Sensors::isIrBBreak() {
#if defined(UNIT_TEST) || defined(SIMULATION)
    return simIrBBroken;
#else
    bool hw = (digitalRead(PIN_IR_B) == LOW);
    return hw || simIrBBroken;
#endif
}

bool Sensors::isMotionActive() {
#if defined(UNIT_TEST) || defined(SIMULATION)
    return simMotion;
#else
    bool hw = (digitalRead(PIN_PIR) == HIGH);
    return hw || simMotion;
#endif
}

bool Sensors::isButtonPressed() {
#if defined(UNIT_TEST) || defined(SIMULATION)
    bool val = simButtonPressed;
    simButtonPressed = false; // consume event
    return val;
#else
    bool event = buttonPressedEvent;
    buttonPressedEvent = false;
    return event || simButtonPressed;
#endif
}

uint16_t Sensors::getLdrRaw() {
#if defined(UNIT_TEST) || defined(SIMULATION)
    return simLdrValue;
#else
    uint16_t hw = analogRead(PIN_LDR);
    return (simLdrValue != 1000) ? simLdrValue : hw;
#endif
}

bool Sensors::isDark() {
    uint16_t ldr = getLdrRaw();
    if (currentDarkState) {
        if (ldr < (LDR_DARK_THRESHOLD - LDR_HYSTERESIS)) {
            currentDarkState = false;
        }
    } else {
        if (ldr > (LDR_DARK_THRESHOLD + LDR_HYSTERESIS)) {
            currentDarkState = true;
        }
    }
    return currentDarkState;
}

void Sensors::setSimulatedIrA(bool broken) { simIrABroken = broken; }
void Sensors::setSimulatedIrB(bool broken) { simIrBBroken = broken; }
void Sensors::setSimulatedMotion(bool motion) { simMotion = motion; }
void Sensors::setSimulatedButton(bool pressed) { simButtonPressed = pressed; }
void Sensors::setSimulatedLdr(uint16_t val) { simLdrValue = val; }
