# Limitations & Safety Notes

## Known Limitations
1. **Side-by-Side Entries**: Dual break-beam sensors count sequential crossings (`A $\rightarrow$ B` or `B $\rightarrow$ A`). If two people enter simultaneously shoulder-to-shoulder, the counter may register 1 instead of 2. For high-density classrooms, overhead computer vision or 3D time-of-flight sensors would be required.
2. **ADC & Wi-Fi Interference on ESP32**: ADC2 on ESP32 cannot be used concurrently with Wi-Fi. Our design strictly uses **ADC1 (GPIO32)** for the LDR to prevent Wi-Fi blocking or crashes.
3. **Sensor Placement**: IR break-beam sensors must be aligned precisely across the doorway at a comfortable height (e.g., waist level).

## Safety Notes
⚠️ **MAINS WIRING WARNING**:
- This prototype demo uses **low-voltage DC relays** (e.g. 5V/12V DC cooling fans and LED strips).
- **Never connect AC mains voltage (110V/220V AC)** directly to the relay module unless the installation is designed, housed in an enclosure, and executed by a **qualified electrician** using properly rated relays, contactors, fuses, and electrical safety standards.
