/**
 * How we calculate this — formulas, sources and assumptions.
 * These values are estimates, not measured emissions.
 */
export const constants = {
  carpool: {
    // BEE CAFE petrol-car figure, kg CO2 per km per passenger.
    kgPerKmPerRider: 0.113,
    // Rider and driver each receive half of one rider's avoided trip.
    riderShare: 0.5,
    driverShare: 0.5,
    note: 'Estimate using Haversine straight-line distance between locality centres and a BEE CAFE petrol-car factor of 0.113 kg CO2/km. Assumes each rider would otherwise have driven alone; the saving for one avoided car trip is split in half between rider and driver so the campus total counts each kg once.',
  },
  wetWaste: {
    // IPCC 2006 Guidelines Vol.5 (Waste): 0.15 * 0.5 * 0.5 * 16/12 * 0.8 * 28 = 1.12 kg CO2e/kg food waste.
    ipccKgCo2ePerKgFood: 1.12,
    // ASSUMPTION: one scanned item represents about 0.1 kg of food waste.
    assumedKgPerItem: 0.1,
    // 1.12 * 0.1 = 0.112, rounded for display to 0.11 kg CO2e.
    kgPerScan: 0.11,
    basis: 'IPCC 2006 Guidelines Vol. 5 (Waste): methane from food waste in an unmanaged dumpsite (0.15 × 0.5 × 0.5 × 16/12 × 0.8 × 28 = 1.12 kg CO2e/kg), multiplied by an assumed 0.1 kg per scanned item ≈ 0.11 kg CO2e.',
    wording: 'POTENTIAL methane avoided if composted. This is only real if the waste is composted or kept out of a dumpsite; campus wet waste is currently collected and dumped.',
  },
  points: {
    wasteScan: 5,
    carpoolPerKg: 10,
    carpoolMin: 5,
    // Sanity caps enforced server-side.
    maxPointsPerAction: 500,
    maxCo2PerAction: 100,
  },
  proof: {
    maxBytes: 5 * 1024 * 1024,
    maxSide: 1024,
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
  },
  rewards: {
    codePattern: /^[A-Z0-9]{4}-[A-Z0-9]{4}$/,
  },
} as const;
