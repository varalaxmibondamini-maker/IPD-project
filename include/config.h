#ifndef CONFIG_H
#include <Arduino.h>
#define CONFIG_H

// --- Hardware Pins ---
#define PIN_IR_A          34      // Outer door IR break-beam (input-only, external pull-up)
#define PIN_IR_B          35      // Inner door IR break-beam (input-only, external pull-up)
#define PIN_PIR           27      // PIR motion sensor digital input
#define PIN_LDR           32      // LDR analog input (ADC1 channel 4)
#define PIN_RELAY_FAN     25      // 2-channel relay CH1 (Fan)
#define PIN_RELAY_LIGHT   26      // 2-channel relay CH2 (Light)
#define PIN_BUTTON        33      // Manual override push button (INPUT_PULLUP)
#define PIN_STATUS_LED    2       // Status LED (onboard LED)

// --- Relay Polarity ---
// Set true if relay activates on LOW level (common for many relay modules)
#define RELAY_ACTIVE_LOW  true

// --- Timeouts & Thresholds ---
#define DEFAULT_VACANCY_TIMEOUT_MS  (5UL * 60UL * 1000UL)   // 5 minutes
#define MAX_OVERRIDE_DURATION_MS    (2UL * 3600UL * 1000UL) // 2 hours
#define PIR_ACTIVE_WINDOW_MS        (60UL * 1000UL)         // 60 seconds
#define SAFETY_RESET_TIMEOUT_MS     (30UL * 60UL * 1000UL)  // 30 minutes without PIR resets stuck count
#define CROSSING_TIMEOUT_MS         2000UL                  // 2 seconds for incomplete door crossing

#define MAX_PEOPLE_CAPACITY         50                      // Maximum people count cap
#define DEBOUNCE_DELAY_MS           50                      // Input debounce time

// --- LDR Daylight Thresholds (with Hysteresis) ---
// Assuming 12-bit ADC (0 - 4095). Higher ADC = darker (depending on wiring, adjust as needed)
#define LDR_DARK_THRESHOLD          2000                    // Below this is bright, above is dark
#define LDR_HYSTERESIS              200                     // Hysteresis band to prevent flickering

// --- Energy & Cost Configuration ---
#define DEFAULT_FAN_WATTS           75.0f                   // Fan power consumption in Watts
#define DEFAULT_LIGHT_WATTS         100.0f                  // Light power consumption in Watts
#define DEFAULT_TARIFF_PER_KWH      0.15f                   // Cost per kWh in currency units (e.g. $)

// --- Persistence Interval ---
#define NVS_SAVE_INTERVAL_MS        (5UL * 60UL * 1000UL)   // Save NVS stats every 5 minutes

#endif // CONFIG_H
