export type ActionType = 'waste_scan' | 'carpool';
export type ActionStatus = 'ok' | 'flagged';
export type BinType = 'wet' | 'dry' | 'recyclable' | 'e-waste';

export interface UserDoc {
  id: string;
  name: string;
  email: string;
  photoURL: string;
  department: string;
  year: string;
  lifetimePoints: number;
  lifetimeCO2: number;
  pointsSpent: number;
  createdAt: number;
  onboarded: boolean;
}

export interface ActionDoc {
  id: string;
  userId: string;
  userName: string;
  actionType: ActionType;
  co2Saved: number;
  points: number;
  proofPhotoUrl: string;
  status: ActionStatus;
  createdAt: number;
  bin?: BinType;
  detail?: string;
  flaggedAt?: number;
}

export interface CampusStats {
  totalCO2: number;
  totalActions: number;
  carpoolCO2: number;
  wetWastePotentialCO2: number;
}

export interface RideDoc {
  id: string;
  driverId: string;
  driverName: string;
  fromId: string;
  toId: string;
  departAt: number;
  seatsTotal: number;
  seatsLeft: number;
  riders: { uid: string; name: string }[];
  status: 'open' | 'completed';
  confirmations: Record<string, boolean>;
  awarded: Record<string, boolean>;
  distanceKm: number;
  co2PerRider: number;
  meetingPlace?: string;
  vehicleNumber?: string;
  createdAt: number;
}

export interface RedemptionDoc {
  id: string;
  userId: string;
  userName: string;
  perkId: string;
  perkName: string;
  pointsCost: number;
  code: string;
  status: 'new' | 'used';
  hidden: boolean;
  createdAt: number;
}

export interface PhotoClaim {
  id: string;
  userId: string;
  createdAt: number;
}
