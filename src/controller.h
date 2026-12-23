#ifndef CONTROLLER_H
#define CONTROLLER_H

#include <Arduino.h>
#include "config.h"

enum SystemMode {
    MODE_AUTO,
    MODE_FORCE_ON,
    MODE_FORCE_OFF
};

class Controller {
public:
    static void init();
    static void update(unsigned long currentMillis);

    static SystemMode getMode();
    static void setMode(SystemMode mode);
    static void cycleMode(); // AUTO -> FORCE_ON -> FORCE_OFF -> AUTO

    static unsigned long getVacancyTimeoutMs();
    static void setVacancyTimeoutMs(unsigned long ms);

    static bool isRoomVacantForTimeout();
    static String getEventLog();
    static void clearEventLog();

private:
    static SystemMode currentMode;
    static unsigned long modeStartTime;
    static unsigned long vacancyTimeoutMs;
    static unsigned long vacantSinceMillis;
    static bool wasOccupied;
    static String lastEventLog;

    static void logEvent(String event);
};

#endif // CONTROLLER_H
