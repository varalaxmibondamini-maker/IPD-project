#include "connectivity.h"
#include "people_counter.h"
#include "occupancy.h"
#include "controller.h"
#include "relays.h"
#include "energy_tracker.h"

#ifndef UNIT_TEST
#define BLYNK_PRINT Serial
#include <WiFi.h>
#include <BlynkSimpleEsp32.h>
#endif

static bool wifiConnectedState = false;
static unsigned long lastWifiRetryMillis = 0;

void Connectivity::init() {
#ifndef UNIT_TEST
    if (String(WIFI_SSID) == "WIFI_SSID_PLACEHOLDER") {
        wifiConnectedState = false;
        return;
    }
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    if (String(BLYNK_AUTH_TOKEN) != "BLYNK_AUTH_TOKEN_PLACEHOLDER") {
        Blynk.config(BLYNK_AUTH_TOKEN);
    }
#endif
}

void Connectivity::update(unsigned long currentMillis) {
#ifndef UNIT_TEST
    if (String(WIFI_SSID) == "WIFI_SSID_PLACEHOLDER") return;

    if (WiFi.status() == WL_CONNECTED) {
        wifiConnectedState = true;
        Blynk.run();
    } else {
        wifiConnectedState = false;
        if ((currentMillis - lastWifiRetryMillis) > 10000UL) {
            lastWifiRetryMillis = currentMillis;
            WiFi.reconnect();
        }
    }
#endif
}

bool Connectivity::isWifiConnected() {
    return wifiConnectedState;
}

void Connectivity::sendBlynkTelemetry() {
#ifndef UNIT_TEST
    if (!wifiConnectedState || String(BLYNK_AUTH_TOKEN) == "BLYNK_AUTH_TOKEN_PLACEHOLDER") return;

    Blynk.virtualWrite(V0, PeopleCounter::getCount());
    Blynk.virtualWrite(V1, (int)Controller::getMode());
    Blynk.virtualWrite(V2, Relays::isFanOn() ? 1 : 0);
    Blynk.virtualWrite(V3, Relays::isLightOn() ? 1 : 0);
    Blynk.virtualWrite(V4, Occupancy::isOccupied() ? 1 : 0);
    Blynk.virtualWrite(V5, EnergyTracker::getHoursOffToday());
    Blynk.virtualWrite(V6, EnergyTracker::getKwhSavedToday());
    Blynk.virtualWrite(V7, EnergyTracker::getKwhSavedTotal());
    Blynk.virtualWrite(V8, EnergyTracker::getCostSavedTotal());
    Blynk.virtualWrite(V11, Controller::getEventLog());
#endif
}

// Blynk virtual pin write handlers
#ifndef UNIT_TEST
BLYNK_WRITE(V9) {
    int val = param.asInt();
    if (val == 1) {
        Controller::cycleMode();
    }
}

BLYNK_WRITE(V10) {
    int minutes = param.asInt();
    if (minutes >= 1 && minutes <= 30) {
        Controller::setVacancyTimeoutMs((unsigned long)minutes * 60UL * 1000UL);
    }
}
#endif
