# Testing Guide (Manual & Simulation Test Cases)

This document outlines manual and simulation test cases to verify the Classroom Energy Saver prototype.

## Test Case 1: Entry & Exit People Counting
- **Action**: Send `enter` command via serial (or block IR_A then IR_B).
- **Expected Result**: People count increments from 0 to 1. Room becomes occupied (`Occupancy = YES`). Fan turns ON.
- **Action**: Send `exit` command via serial (or block IR_B then IR_A).
- **Expected Result**: People count decrements from 1 to 0.

## Test Case 2: Incomplete Crossing & Timeout
- **Action**: Block IR_A only, and wait > 2 seconds without blocking IR_B.
- **Expected Result**: Crossing state machine times out and resets to `IDLE`. Count remains unchanged.

## Test Case 3: Vacancy Timeout & Energy Savings
- **Action**: With count at 0 and no motion (`motion` not sent), send `tick 5m` (or wait 5 minutes).
- **Expected Result**: Fan and light switch OFF. Energy tracker logs hours off and accumulates saved kWh.

## Test Case 4: LDR Daylight Hysteresis
- **Action**: Send `bright` command (LDR = 500) while room is occupied.
- **Expected Result**: Fan turns ON, but Light stays OFF.
- **Action**: Send `dark` command (LDR = 3000).
- **Expected Result**: Light turns ON.

## Test Case 5: Manual Override & Timeout
- **Action**: Press the physical button (or send V9 command).
- **Expected Result**: Mode cycles from `AUTO` -> `FORCE_ON` -> `FORCE_OFF` -> `AUTO`. Status LED blink pattern changes accordingly.
- **Action**: Simulate 2 hours passing (`tick 2h`).
- **Expected Result**: Forced mode automatically reverts to `AUTO`.
