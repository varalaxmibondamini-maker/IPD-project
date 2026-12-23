#ifndef SIMULATION_H
#define SIMULATION_H

#include <Arduino.h>

class Simulation {
public:
    static void init();
    static void update();
    static unsigned long getSimulatedMillisOffset();

private:
    static unsigned long simMillisOffset;
    static void processCommand(String cmd);
};

#endif // SIMULATION_H
