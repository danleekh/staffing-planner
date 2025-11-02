export type WeekISO = string;
export type InitiativeID = string;
export type EngineerID = string;
export type TeamID = string;

export interface EngineerInfo {
  ID: EngineerID;
  Name: string;
  CapacityName: string;
  SPPerWeek: number;
  Competencies: string[];
  TeamID: TeamID;
  TeamName: string;
}

export interface InitiativeBar {
  // Initiative metadata
  InitiativeID: InitiativeID;
  InitiativeName: string;
  InitiativeTotalSP: number;

  // Timeline (in weeks)
  InitiativeStartWeek: WeekISO;
  InitiativeEndWeek: WeekISO;
  InitiativeDuration: number;

  // Assignment
  AssignmentStartWeek: WeekISO;
  AssignmentEndWeek: WeekISO;
  AssignmentDuration: number;
  AllocationPct: number;

  // Position
  OffsetFromStart: number;
  OffsetFromEnd: number;

  // Derived
  AllocatedSPPerWeek: number;
  TotalAllocatedSP: number;
}

export interface WeeklyTotal {
  Week: WeekISO;
  AllocationPct: number; // Total allocation percentage for this week
  TotalSP: number; // Total SP allocated for this week
}

export interface EngineerTotal {
  TotalSP: number; // Total SP across all weeks
  AverageAllocation: number; // Average allocation percentage
  WeeksWithWork: number; // Number of weeks with assignments
}

export interface TeamInfo {
  ID: TeamID;
  Name: string;
  LeadEngineerID?: EngineerID | null;
  MemberIDs: EngineerID[];
}
