# Classroom Energy Saver (ESP32)

An intelligent IoT-enabled ESP32 system designed to eliminate wasted electricity in empty classrooms by automatically controlling lights and fans based on occupancy, people counting, and daylight sensing, while tracking energy savings on a Blynk dashboard.

---

## Features
- **People Counter**: Dual IR break-beam sensors with a direction-detection state machine and 2-second incomplete crossing timeout.
- **Occupancy Management**: Combines people count and PIR motion sensing (60s active window) with a 30-minute safety reset to recover from counting drift.
- **Automatic Control (AUTO Mode)**: Switches fan ON when occupied, light ON only if dark (using LDR with dual threshold hysteresis), and turns loads OFF after a configurable vacancy timeout (default 5 min).
- **Manual Override**: Push button cycles `AUTO` -> `FORCE_ON` -> `FORCE_OFF` -> `AUTO` (with 2-hour auto-revert).
- **Offline Resilience**: Runs 100% locally using `millis()` with background Wi-Fi and Blynk reconnection.
- **Energy Tracking & Persistence**: Calculates saved kWh, runtime, and cost using tariff settings, persisting cumulative totals to ESP32 NVS Preferences every 5 minutes and on state changes.
- **Simulation Mode**: Interactive Serial Monitor command set (`enter`, `exit`, `motion`, `dark`, `bright`, `tick`, `status`) for demonstration and testing without physical hardware.

---

## Wiring Table

| Pin | Component | Description & Notes |
| :--- | :--- | :--- |
| **GPIO34** | `IR_A` (Outer Beam) | Input-only; requires external 10k pull-up resistor to 3.3V |
| **GPIO35** | `IR_B` (Inner Beam) | Input-only; requires external 10k pull-up resistor to 3.3V |
| **GPIO27** | `PIR` | Digital motion detector output |
| **GPIO32** | `LDR` | ADC1 Channel 4 with 10k voltage divider |
| **GPIO25** | `RELAY_FAN` | CH1 Relay output for DC Fan (Safe LOW at boot) |
| **GPIO26** | `RELAY_LIGHT` | CH2 Relay output for LED Strip (Safe LOW at boot) |
| **GPIO33** | `BUTTON` | Manual override push button (`INPUT_PULLUP`, active LOW) |
| **GPIO2** | `STATUS_LED` | Onboard status indicator LED |

---

## System Architecture (Block Diagram)

```mermaid
graph TD
    IR_A[IR Beam A (GPIO34)] --> FSM[People Counter FSM]
    IR_B[IR Beam B (GPIO35)] --> FSM
    PIR[PIR Motion (GPIO27)] --> Occ[Occupancy Logic]
    FSM --> Occ
    LDR[LDR Sensor (GPIO32)] --> Ctrl[Controller / AUTO Mode]
    Occ --> Ctrl
    Btn[Button (GPIO33)] --> Ctrl
    Ctrl --> Relays[Relays: Fan & Light]
    Ctrl --> Energy[Energy Tracker]
    Energy --> NVS[(ESP32 NVS Storage)]
    Ctrl --> Blynk[Blynk IoT Dashboard]
    WiFi[Wi-Fi Reconnect] --> Blynk
```

---

## Setup & Flashing

1. **Clone and Open in PlatformIO** (ensure path is in a clean ASCII directory, e.g. `C:\Temp\opencode\energy_saver`).
2. **Configure Secrets**:
   - Copy `include/secrets.example.h` to `include/secrets.h`.
   - Fill in your `BLYNK_TEMPLATE_ID`, `BLYNK_TEMPLATE_NAME`, `WIFI_SSID`, `WIFI_PASSWORD`, and `BLYNK_AUTH_TOKEN`.
3. **Build & Flash**:
   ```bash
   pio run --target upload
   pio device monitor
   ```

---

## Blynk Dashboard Setup

Create a new Blynk Template with the following Virtual Datastreams:
- **V0**: People Count (Integer)
- **V1**: System Mode (Integer: 0=AUTO, 1=FORCE_ON, 2=FORCE_OFF)
- **V2**: Fan State (Integer: 0/1)
- **V3**: Light State (Integer: 0/1)
- **V4**: Room Occupied (Integer: 0/1)
- **V5**: Hours Off Today (Double)
- **V6**: kWh Saved Today (Double)
- **V7**: kWh Saved Total (Double)
- **V8**: Cost Saved (Double)
- **V9**: Remote Override Switch (Button / Virtual Switch)
- **V10**: Vacancy Timeout Slider (Integer: 1 - 30 minutes)
- **V11**: Event Log (String)

---

## Simulation Mode

Over the Serial Monitor (`115200 baud`), type:
- `enter` $\rightarrow$ Simulates entering person (beam A then B)
- `exit` $\rightarrow$ Simulates exiting person (beam B then A)
- `motion` $\rightarrow$ Triggers PIR motion event
- `dark` $\rightarrow$ Simulates dark room condition
- `bright` $\rightarrow$ Simulates daylight condition
- `tick 5m` $\rightarrow$ Advances simulated time by 5 minutes
- `status` $\rightarrow$ Prints current system status, count, and energy metrics
