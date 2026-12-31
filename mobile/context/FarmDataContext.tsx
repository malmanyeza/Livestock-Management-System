import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { supabase } from '../utils/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RecurrenceRule } from '../utils/recurrence';
import { PLAN_LIMITS, getEffectivePlanTier } from '../utils/subscriptionLimits';

export type { RecurrenceRule };

// --- TYPE DEFINITIONS ---

export interface Animal {
  id: string;
  tag: string;
  age: string; // e.g. "4y 2m"
  dateOfBirth: string;
  breed: string;
  sex: 'Male' | 'Female';
  stockType: 'Cow' | 'Heifer' | 'Bull' | 'Steer' | 'Calve' | 'Goat' | 'Sheep' | 'Pig' | 'Chicken' | 'Bullying Heifer';
  source: 'Born' | 'Purchased';
  weight?: number; // current weight in kg
  previousWeight?: number; // previous weight in kg
  daysBetweenWeights?: number; // days elapsed between weights
  bcs?: number; // Body Condition Score (1.0 to 5.0)
  isBreedingCow?: boolean;
  observer?: string;
  birthWeight?: string;
  deliveryType?: 'Natural' | 'Assisted' | 'C-Section';
  sire?: string;
  dam?: string;
  dateOfWeaning?: string;
  weaningWeight?: number;
  description?: string;
  weight30day?: number;
  weight100day?: number;
  weight1weekPostWeaning?: number;
  weight6monthsPostWeaning?: number;
  calfStatus?: 'Active' | 'Replacement' | 'Sold';
  preWeaningMortality?: boolean;
}

export interface HealthRecord {
  id: string;
  animalId: string;
  date: string;
  treatment: string;
  withdrawalPeriod?: string;
  pregnancySafe?: 'Yes' | 'No';
  status: 'Completed' | 'Scheduled' | 'Pending';
  specialNotes?: string;
  doneBy?: string;
}

export interface BreedingRecord {
  id: string;
  earTagNumber: string;
  stockType: 'Cow' | 'Heifer' | 'Goat' | 'Sheep' | 'Pig' | 'Bullying Heifer';
  bodyConditionScore: number;
  heatDetectionDate: string;
  observer: string;
  servicedDate?: string;
  breedingStatus: 'Bred' | 'Open' | 'Confirmed Pregnant' | 'Failed';
  breedingMethod?: 'AI' | 'Natural' | 'Embryo Transfer';
  aiTechnician?: string;
  sireId?: string;
  strawId?: string;
  semenViability?: number; // percentage
  returnToHeatDate1?: string;
  dateServed2?: string;
  breedingMethod2?: 'AI' | 'Natural';
  sireUsed2?: string;
  returnToHeatDate2?: string;
}

export interface PregnancyRecord {
  id: string;
  cowEarTag: string;
  bodyConditionScore: number;
  lastServiceDate: string;
  firstTrimesterPD: 'Positive' | 'Negative' | 'Inconclusive' | 'Not Tested';
  secondTrimesterPD: 'Positive' | 'Negative' | 'Inconclusive' | 'Not Tested';
  thirdTrimesterPD: 'Positive' | 'Negative' | 'Inconclusive' | 'Not Tested';
  gestationPeriod: number; // in days
  expectedCalvingDate: string;
  actualCalvingDate?: string;
  calfId?: string;
  calfSex?: 'Male' | 'Female';
  deliveryType?: 'Natural' | 'Assisted' | 'C-Section';
  averageBCS: number;
  expectedReturnToHeatDate: string;
  actualFirstHeatDate?: string;
  expectedSecondHeatDate?: string;
  actualSecondHeatDate?: string;
}

export interface FeedRecord {
  id: string;
  animalGroup: string;
  feedType: string;
  quantityConsumed: number; // in kg
  costPerKg: number;
  date: string;
}

export interface ProductionRecord {
  id: string;
  animalId: string;
  type: 'Milk' | 'Eggs' | 'Wool' | 'Weight';
  quantity: number; // liters, count, kg
  date: string;
}

export interface MortalityRecord {
  id: string;
  animalId: string;
  date: string;
  cause: string;
  description: string;
  observer?: string;
  isPreWeaning: boolean;
}

export interface TransactionRecord {
  id: string;
  date: string;
  description: string;
  amount: number; // positive for sale, negative for purchase
  type: 'Sale' | 'Purchase';
}

export interface Drug {
  id: string;
  drugClass: string;
  type: string;
  name: string;
  withdrawalPeriod: string;
  pregnancySafe: 'Yes' | 'No';
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  expiryDate?: string;
  lastUpdated?: string;
}

export interface FeedInventoryItem {
  id: string;
  name: string;
  type: string;
  quantity: string;
  unit: string;
  supplier?: string;
  lastUpdated: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
}


export interface BullBreedingRecord {
  id: string;
  bullId: string;
  date: string;
  age: string;
  pe: 'Excellent' | 'Good' | 'Poor';
  spermMotility: string;
  spermMorphology: string;
  scrotal: string;
  libido: 'Excellent' | 'Good' | 'Poor';
  score: string;
  classification: 'SPB' | 'USPB' | 'CD';
}

export interface AnimalWeight {
  id: string;
  animalTag: string;
  year: number;
  jan?: string;
  feb?: string;
  mar?: string;
  apr?: string;
  may?: string;
  jun?: string;
  jul?: string;
  aug?: string;
  sep?: string;
  oct?: string;
  nov?: string;
  dec?: string;
}

export interface MetricOverride {
  attained: string;
  target: string;
}

export interface RecordsOverrides {
  [key: string]: MetricOverride;
}

export interface PregnancyMetricOverride {
  attained?: string;
  target?: string;
}

export interface PregnancyOverrides {
  conceptionRate?: PregnancyMetricOverride;
  incalfRate42d?: PregnancyMetricOverride;
  incalfRate100d?: PregnancyMetricOverride;
  firstTrimesterPD?: PregnancyMetricOverride;
  secondTrimesterPD?: PregnancyMetricOverride;
  thirdTrimesterPD?: PregnancyMetricOverride;
  bcsAtService?: PregnancyMetricOverride;
  lastUpdated?: string;
}

export interface CalvingOverrides {
  interval: string;
  lastUpdated: string;
}

export interface GeneticsTargetItem {
  attained: number; // 0 or 5
  target: number;   // always 5
}

export interface GeneticsTargets {
  breedingBCS?: GeneticsTargetItem;
  inCalf?: GeneticsTargetItem;
  conceptionRate?: GeneticsTargetItem;
  firstTrimesterPD?: GeneticsTargetItem;
  secondTrimesterPD?: GeneticsTargetItem;
  thirdTrimesterPD?: GeneticsTargetItem;
  calvingInterval?: GeneticsTargetItem;
  calfMortality?: GeneticsTargetItem;
  calfCropPercent?: GeneticsTargetItem;
  vigour?: GeneticsTargetItem;
  lastUpdated?: string;
}

export interface FarmInspection {
  // Nutrition (1-5)
  herdBcs: number;
  nutritionalDeficiencies: number; // 1 = yes, 5 = no (calculated average)
  dungConsistency: number;
  rumenFill: number;
  coatSkin: number;
  motilityLocomotion: number;
  growthRatePerception: number; // calculated average from growth questionnaire
  muscleDefinition: number;
  frameSizing: number;
  fatCoverDevelopment: number;
  skeletalSymmetry: number;
  overallNutritionalHealth: number; // calculated average from management questionnaire
  bunkFeedAvailability: number;
  rationSortingBehaviour: number;
  waterQualityAccess: number;
  forageQualityPerception: number;

  // Genetics (1-5)
  overallGeneticReproductivePerformance: number;
  overallGeneticQuality: number;
  // Health (1-5)
  vaccinationCoverage: number; // calculated average from vaccination questionnaire
  vaccProtocolAdherence: number;
  vaccHerdPenetration: number;
  vaccTimingAccuracy: number;
  vaccColdChainIntegrity: number;
  biosecurityRating: number; // calculated average from biosecurity questionnaire
  quarantineIntakeIsolation: number;
  herdTrackingMovementLogs: number;
  farmBoundaryPestControl: number;
  sanitationVisitorControl: number;
  dewormingPractice: number; // calculated average from deworming questionnaire
  dewormingTiming: number;
  dewormingRotation: number;
  dewormingPrecision: number;
  dewormingTargeted: number;
  prudentAnthelmintic: number; // calculated average from anthelmintic questionnaire
  anthelminticClassSelection: number;
  anthelminticAdminRoute: number;
  anthelminticEquipmentCalib: number;
  anthelminticWithholdingComp: number;
  prudentAntibiotics: number; // calculated average from antibiotic questionnaire
  antibioticPrescriptionControl: number;
  antibioticDrugClassification: number;
  antibioticTreatmentRecords: number;
  antibioticCourseCompletion: number;
  drugBoxManagement: number; // calculated average from drug box questionnaire
  dbExpiryInventory: number;
  dbStorageCleanliness: number;
  dbSecurityAccess: number;
  dbDisposalPractices: number;
  cpdStaffControl: number; // calculated average from CPD questionnaire
  cpdTrainingFrequency: number;
  cpdProtocolAwareness: number;
  cpdVetCollaboration: number;
  cpdBenchmarkTracking: number;
  // Records (1-5)
  recordsSatisfaction: number;
  recordsTraceability: number;
  recordAccessibilityUsage: number;
  recordsTrainingEvidence: number;
  maintainsBirth: boolean;
  maintainsMovements: boolean;
  maintainsHealth: boolean;
  maintainsMortalities: boolean;
  maintainsFeed: boolean;
  recordsOverrides?: RecordsOverrides;
  pregnancyOverrides?: PregnancyOverrides;
  calvingOverrides?: CalvingOverrides;
  geneticsTargets?: GeneticsTargets;
  updatedAt?: string;
}


export interface FarmEvent {
  id: string;
  date: string;
  type: string;
  event: string;
  tag: string;
  diagnosis: string;
  notes: string;
  doneBy: string;
  status: 'pending' | 'completed' | 'overdue';
  repeat?: RecurrenceRule;
}

export interface TodoTask {
  id: string;
  date: string;
  description: string;
  status: 'pending' | 'completed' | 'overdue';
  createdBy: string;
  lastEdited: string;
  priority: 'high' | 'medium' | 'low';
  repeat?: RecurrenceRule;
}

export interface Observation {
  id: string;
  date: string;
  tag: string;
  category?: string;
  subCategory?: string;
  points?: number;
  verificationStatus?: 'pending' | 'verified' | 'rejected';
  observation: string;
  observer: string;
  severity: 'high' | 'medium' | 'low';
  status: 'resolved' | 'unresolved';
  repeat?: RecurrenceRule;
}

interface FarmDataContextProps {
  animals: Animal[];
  healthRecords: HealthRecord[];
  breedingRecords: BreedingRecord[];
  pregnancyRecords: PregnancyRecord[];
  feedRecords: FeedRecord[];
  productionRecords: ProductionRecord[];
  mortalityRecords: MortalityRecord[];
  transactions: TransactionRecord[];
  farmInspection: FarmInspection;
  bullBreedingRecords: BullBreedingRecord[];
  animalWeights: AnimalWeight[];
  drugs: Drug[];
  feedInventory: FeedInventoryItem[];
  farmEvents: FarmEvent[];
  todoList: TodoTask[];
  observations: Observation[];

  addFarmEvent: (event: Omit<FarmEvent, 'id'>) => Promise<void>;
  addTodoTask: (todo: Omit<TodoTask, 'id'>) => Promise<void>;
  addObservation: (obs: Omit<Observation, 'id'>) => Promise<void>;
  verifyObservation: (id: string, status: 'pending' | 'verified' | 'rejected') => Promise<void>;
  toggleTodoStatus: (id: string, currentStatus: 'pending' | 'completed' | 'overdue') => Promise<void>;
  updateFarmEvent: (id: string, updates: Partial<FarmEvent>) => Promise<void>;
  updateObservation: (id: string, updates: Partial<Observation>) => Promise<void>;
  updateTodoTask: (id: string, updates: Partial<TodoTask>) => Promise<void>;

  // Auth States
  user: any;
  session: any;
  profile: Profile | null;
  loadingAuth: boolean;
  farmers: Profile[];
  selectedFarmer: Profile | null;
  setSelectedFarmer: (farmer: Profile | null) => void;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  
  // Offline & Local Cache States
  isOffline: boolean;
  lastSyncTime: string | null;
  refreshData: () => Promise<void>;
  
  // Actions
  addAnimal: (animal: Omit<Animal, 'id'>) => Promise<void>;
  deleteAnimal: (tag: string) => Promise<void>;
  addHealthRecord: (record: Omit<HealthRecord, 'id'>) => Promise<void>;
  addBreedingRecord: (record: Omit<BreedingRecord, 'id'>) => Promise<void>;
  addPregnancyRecord: (record: Omit<PregnancyRecord, 'id'>) => Promise<void>;
  addFeedRecord: (record: Omit<FeedRecord, 'id'>) => Promise<void>;
  addProductionRecord: (record: Omit<ProductionRecord, 'id'>) => Promise<void>;
  addMortalityRecord: (record: Omit<MortalityRecord, 'id'>) => Promise<void>;
  addTransaction: (record: Omit<TransactionRecord, 'id'>) => Promise<void>;
  updateFarmInspection: (updatesOrField: Partial<FarmInspection> | keyof FarmInspection, value?: any) => void;
  updateAnimal: (tag: string, updates: Partial<Animal>) => void;
  updateAnimalWeight: (tag: string, weight: number, previousWeight?: number, daysBetweenWeights?: number) => void;
  addBullBreedingRecord: (record: Omit<BullBreedingRecord, 'id'>) => Promise<void>;
  updateBullBreedingRecord: (id: string, record: Partial<Omit<BullBreedingRecord, 'id'>>) => Promise<void>;
  deleteBullBreedingRecord: (id: string) => Promise<void>;
  saveAnimalWeight: (record: Omit<AnimalWeight, 'id'>) => Promise<void>;
  addDrug: (record: Omit<Drug, 'id'>) => Promise<void>;
  updateDrug: (id: string, updates: Partial<Drug>) => Promise<void>;
  deleteDrug: (id: string) => Promise<void>;
  addFeedInventoryItem: (record: Omit<FeedInventoryItem, 'id'>) => Promise<void>;
  updateFeedInventoryItem: (id: string, updates: Partial<FeedInventoryItem>) => Promise<void>;
  deleteFeedInventoryItem: (id: string) => Promise<void>;
  updateHealthRecord: (id: string, updates: Partial<HealthRecord>) => Promise<void>;
  updateBreedingRecord: (id: string, updates: Partial<BreedingRecord>) => Promise<void>;
  updatePregnancyRecord: (id: string, updates: Partial<PregnancyRecord>) => Promise<void>;
  updateMortalityRecord: (id: string, updates: Partial<MortalityRecord>) => Promise<void>;
  deleteMortalityRecord: (id: string) => Promise<void>;
  updateTransaction: (id: string, updates: Partial<TransactionRecord>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  selectedProductionYear: number;
  setSelectedProductionYear: (year: number) => void;

  // Derived Metrics & Scores
  metrics: {
    // Nutrition
    adg: { goats: number; cattle: number; sheep: number; pigs: number };
    fcr: { cattle: number; chicken: number; dairy: number; pigs: number };
    averageHerdBCS: number;
    averageBreedingBCS: number;
    // Reproduction
    avgBirthingToServiceInterval: number;
    heatDetectionRate: number;
    submissionRate: number;
    conceptionRate: number;
    pregnancyRate28d: number;
    pregnancyRate42d: number;
    pregnancyRate200d: number;
    pregnancyRateCycle: number;
    calvingRate21d: number;
    barrenCowRate: number;
    calvingPercentage: number;
    // Production
    weaningPercentage: number;
    preWeaningDLWG: number;
    postWeaningDLWG: number;
    mortalityRates: { preWeaning: number; postWeaning: number; herd: number; chicken: number };
    weaningRate: number;
    // Category Scores (0 - 100)
    scoreNutrition: number;
    scoreGenetics: number;
    scoreHealth: number;
    scoreProduction: number;
    scoreRecords: number;
    scoreDLShift: number;
  };
}

// --- DATABASE MAPPING HELPERS ---

const mapAnimalFromDb = (row: any): Animal => ({
  id: row.id,
  tag: row.tag,
  age: row.age || '',
  dateOfBirth: row.date_of_birth || '',
  breed: row.breed || '',
  sex: row.sex,
  stockType: row.stock_type,
  source: row.source,
  weight: row.weight != null ? Number(row.weight) : undefined,
  previousWeight: row.previous_weight != null ? Number(row.previous_weight) : undefined,
  daysBetweenWeights: row.days_between_weights != null ? Number(row.days_between_weights) : undefined,
  bcs: row.bcs != null ? Number(row.bcs) : undefined,
  isBreedingCow: row.is_breeding_cow ?? false,
  observer: row.observer || '',
  birthWeight: row.birth_weight || '',
  deliveryType: row.delivery_type || undefined,
  sire: row.sire || '',
  dam: row.dam || '',
  dateOfWeaning: row.date_of_weaning || '',
  weaningWeight: row.weaning_weight != null ? Number(row.weaning_weight) : undefined,
  description: row.description || '',
  weight30day: row.weight_30day != null ? Number(row.weight_30day) : undefined,
  weight100day: row.weight_100day != null ? Number(row.weight_100day) : undefined,
  weight1weekPostWeaning: row.weight_1week_post_weaning != null ? Number(row.weight_1week_post_weaning) : undefined,
  weight6monthsPostWeaning: row.weight_6months_post_weaning != null ? Number(row.weight_6months_post_weaning) : undefined,
  calfStatus: row.calf_status || undefined,
  preWeaningMortality: row.pre_weaning_mortality ?? false,
});

const mapHealthFromDb = (row: any): HealthRecord => ({
  id: row.id,
  animalId: row.animal_tag,
  date: row.date,
  treatment: row.treatment,
  withdrawalPeriod: row.withdrawal_period || undefined,
  pregnancySafe: row.pregnancy_safe || undefined,
  status: row.status,
  specialNotes: row.special_notes || '',
  doneBy: row.done_by || '',
});

const mapBreedingFromDb = (row: any): BreedingRecord => ({
  id: row.id,
  earTagNumber: row.ear_tag_number,
  stockType: row.stock_type,
  bodyConditionScore: row.body_condition_score != null ? Number(row.body_condition_score) : 0,
  heatDetectionDate: row.heat_detection_date,
  observer: row.observer || '',
  servicedDate: row.serviced_date || undefined,
  breedingStatus: row.breeding_status,
  breedingMethod: row.breeding_method || undefined,
  aiTechnician: row.ai_technician || undefined,
  sireId: row.sire_id || undefined,
  strawId: row.straw_id || undefined,
  semenViability: row.semen_viability != null ? Number(row.semen_viability) : undefined,
  returnToHeatDate1: row.return_to_heat_date_1 || undefined,
  dateServed2: row.date_served_2 || undefined,
  breedingMethod2: row.breeding_method_2 || undefined,
  sireUsed2: row.sire_used_2 || undefined,
  returnToHeatDate2: row.return_to_heat_date_2 || undefined,
});

const mapPregnancyFromDb = (row: any): PregnancyRecord => ({
  id: row.id,
  cowEarTag: row.cow_ear_tag,
  bodyConditionScore: row.body_condition_score != null ? Number(row.body_condition_score) : 0,
  lastServiceDate: row.last_service_date,
  firstTrimesterPD: row.first_trimester_pd,
  secondTrimesterPD: row.second_trimester_pd,
  thirdTrimesterPD: row.third_trimester_pd,
  gestationPeriod: row.gestation_period != null ? Number(row.gestation_period) : 0,
  expectedCalvingDate: row.expected_calving_date || '',
  actualCalvingDate: row.actual_calving_date || undefined,
  calfId: row.calf_id || undefined,
  calfSex: row.calf_sex || undefined,
  deliveryType: row.delivery_type || undefined,
  averageBCS: row.average_bcs != null ? Number(row.average_bcs) : 0,
  expectedReturnToHeatDate: row.expected_return_to_heat_date || '',
  actualFirstHeatDate: row.actual_first_heat_date || undefined,
  expectedSecondHeatDate: row.expected_second_heat_date || undefined,
  actualSecondHeatDate: row.actual_second_heat_date || undefined,
});

const mapFeedFromDb = (row: any): FeedRecord => ({
  id: row.id,
  animalGroup: row.animal_group,
  feedType: row.feed_type,
  quantityConsumed: row.quantity_consumed != null ? Number(row.quantity_consumed) : 0,
  costPerKg: row.cost_per_kg != null ? Number(row.cost_per_kg) : 0,
  date: row.date,
});

const mapProductionFromDb = (row: any): ProductionRecord => ({
  id: row.id,
  animalId: row.animal_tag,
  type: row.type,
  quantity: row.quantity != null ? Number(row.quantity) : 0,
  date: row.date,
});

const mapMortalityFromDb = (row: any): MortalityRecord => ({
  id: row.id,
  animalId: row.animal_tag,
  date: row.date,
  cause: row.cause,
  description: row.description || '',
  observer: row.observer || '',
  isPreWeaning: row.is_pre_weaning ?? false,
});

const mapTransactionFromDb = (row: any): TransactionRecord => ({
  id: row.id,
  date: row.date,
  description: row.description,
  amount: row.amount != null ? Number(row.amount) : 0,
  type: row.type,
});

const mapBullBreedingFromDb = (row: any): BullBreedingRecord => ({
  id: row.id,
  bullId: row.bull_id,
  date: row.date,
  age: row.age || '',
  pe: row.pe,
  spermMotility: row.sperm_motility || '',
  spermMorphology: row.sperm_morphology || '',
  scrotal: row.scrotal || '',
  libido: row.libido,
  score: row.score || '',
  classification: row.classification,
});

const mapDrugFromDb = (row: any): Drug => ({
  id: row.id,
  drugClass: row.drug_class,
  type: row.type,
  name: row.name,
  withdrawalPeriod: row.withdrawal_period || '',
  pregnancySafe: row.pregnancy_safe,
  stockStatus: row.stock_status,
  expiryDate: row.expiry_date || '',
  lastUpdated: row.last_updated || row.created_at || undefined,
});

const mapFeedInventoryFromDb = (row: any): FeedInventoryItem => ({
  id: row.id,
  name: row.name,
  type: row.type,
  quantity: row.quantity,
  unit: row.unit,
  supplier: row.supplier || '',
  lastUpdated: row.last_updated,
  status: row.status,
});


const mapWeightFromDb = (row: any): AnimalWeight => ({
  id: row.id,
  animalTag: row.animal_tag,
  year: Number(row.year),
  jan: row.jan != null ? String(row.jan) : '',
  feb: row.feb != null ? String(row.feb) : '',
  mar: row.mar != null ? String(row.mar) : '',
  apr: row.apr != null ? String(row.apr) : '',
  may: row.may != null ? String(row.may) : '',
  jun: row.jun != null ? String(row.jun) : '',
  jul: row.jul != null ? String(row.jul) : '',
  aug: row.aug != null ? String(row.aug) : '',
  sep: row.sep != null ? String(row.sep) : '',
  oct: row.oct != null ? String(row.oct) : '',
  nov: row.nov != null ? String(row.nov) : '',
  dec: row.dec != null ? String(row.dec) : '',
});

const mapFarmEventFromDb = (row: any): FarmEvent => ({
  id: row.id,
  date: row.date,
  type: row.type,
  event: row.event,
  tag: row.tag,
  diagnosis: row.diagnosis,
  notes: row.notes,
  doneBy: row.done_by,
  status: row.status,
  repeat: row.repeat_rule || undefined,
});

const mapTodoFromDb = (row: any): TodoTask => ({
  id: row.id,
  date: row.date,
  description: row.description,
  status: row.status,
  createdBy: row.created_by,
  lastEdited: row.last_edited,
  priority: row.priority,
  repeat: row.repeat_rule || undefined,
});

const mapObservationFromDb = (row: any): Observation => {
  const match = (row.observation || '').match(/^\[(.*?)\]\s+(.*)$/);
  const legacyCategory = match ? match[1] : 'Other';
  const observationText = match ? match[2] : row.observation || '';
  
  return {
    id: row.id,
    date: row.date,
    tag: row.tag,
    category: row.category || legacyCategory,
    subCategory: row.sub_category,
    points: row.points || 0,
    verificationStatus: row.verification_status || 'verified',
    observation: observationText,
    severity: row.severity,
    observer: row.observer,
    status: row.status || 'unresolved',
    repeat: row.repeat_rule || undefined,
  };
};

const FarmDataContext = createContext<FarmDataContextProps | undefined>(undefined);

// --- INITIAL STATE ---

const initialAnimals: Animal[] = [];
const initialHealthRecords: HealthRecord[] = [];
const initialBreedingRecords: BreedingRecord[] = [];
const initialPregnancyRecords: PregnancyRecord[] = [];
const initialFeedRecords: FeedRecord[] = [];
const initialProductionRecords: ProductionRecord[] = [];
const initialMortalityRecords: MortalityRecord[] = [];
const initialTransactions: TransactionRecord[] = [];
const initialDrugs: Drug[] = [];
const initialFeedInventory: FeedInventoryItem[] = [];


const initialBullBreedingRecords: BullBreedingRecord[] = [
  {
    id: 'B1',
    bullId: 'TAG123',
    date: '2025-06-15',
    age: '2.5 years',
    pe: 'Excellent',
    spermMotility: '80%',
    spermMorphology: '85%',
    scrotal: '36 cm',
    libido: 'Excellent',
    score: '95',
    classification: 'SPB'
  },
  {
    id: 'B2',
    bullId: 'TAG101',
    date: '2025-06-20',
    age: '3 years',
    pe: 'Good',
    spermMotility: '70%',
    spermMorphology: '65%',
    scrotal: '34 cm',
    libido: 'Good',
    score: '75',
    classification: 'SPB'
  }
];

const initialAnimalWeights: AnimalWeight[] = [
  {
    id: 'W1',
    animalTag: 'TAG123',
    year: 2026,
    jan: '650',
    feb: '665',
    mar: '680',
    apr: '695',
    may: '705',
    jun: '720',
    jul: '735',
    aug: '750',
    sep: '765',
    oct: '780',
    nov: '790',
    dec: '800'
  },
  {
    id: 'W2',
    animalTag: 'TAG456',
    year: 2026,
    jan: '490',
    feb: '495',
    mar: '500',
    apr: '505',
    may: '510',
    jun: '515',
    jul: '520',
    aug: '525',
    sep: '530',
    oct: '535',
    nov: '540',
    dec: '545'
  }
];

const initialFarmInspection: FarmInspection = {
  herdBcs: 3,
  nutritionalDeficiencies: 4.25, // 1=Poor, 5=Excellent (meaning minimal deficiencies)
  dungConsistency: 4,
  rumenFill: 4,
  coatSkin: 4.5,
  motilityLocomotion: 4.5,
  growthRatePerception: 3.5,
  muscleDefinition: 3,
  frameSizing: 4,
  fatCoverDevelopment: 3,
  skeletalSymmetry: 4,
  overallNutritionalHealth: 4,
  bunkFeedAvailability: 4,
  rationSortingBehaviour: 4,
  waterQualityAccess: 4,
  forageQualityPerception: 4,

  overallGeneticReproductivePerformance: 3.8,
  overallGeneticQuality: 4,
  vaccinationCoverage: 4.2,
  vaccProtocolAdherence: 4,
  vaccHerdPenetration: 4,
  vaccTimingAccuracy: 4,
  vaccColdChainIntegrity: 5,
  biosecurityRating: 3.5,
  quarantineIntakeIsolation: 4,
  herdTrackingMovementLogs: 4,
  farmBoundaryPestControl: 3,
  sanitationVisitorControl: 3,
  dewormingPractice: 4,
  dewormingTiming: 4,
  dewormingRotation: 4,
  dewormingPrecision: 4,
  dewormingTargeted: 4,
  prudentAnthelmintic: 4,
  anthelminticClassSelection: 4,
  anthelminticAdminRoute: 4,
  anthelminticEquipmentCalib: 4,
  anthelminticWithholdingComp: 4,
  prudentAntibiotics: 4,
  antibioticPrescriptionControl: 4,
  antibioticDrugClassification: 4,
  antibioticTreatmentRecords: 4,
  antibioticCourseCompletion: 4,
  drugBoxManagement: 4,
  dbExpiryInventory: 4,
  dbStorageCleanliness: 4,
  dbSecurityAccess: 4,
  dbDisposalPractices: 5,
  cpdStaffControl: 4,
  cpdTrainingFrequency: 4,
  cpdProtocolAwareness: 4,
  cpdVetCollaboration: 4,
  cpdBenchmarkTracking: 4,
  recordsSatisfaction: 4,
  recordsTraceability: 4,
  recordAccessibilityUsage: 4.2,
  recordsTrainingEvidence: 4,
  maintainsBirth: true,
  maintainsMovements: true,
  maintainsHealth: true,
  maintainsMortalities: true,
  maintainsFeed: true,
  recordsOverrides: {},
  pregnancyOverrides: {},
  calvingOverrides: undefined,
};

const emptyFarmInspection: FarmInspection = {
  herdBcs: 0,
  nutritionalDeficiencies: 0,
  dungConsistency: 0,
  rumenFill: 0,
  coatSkin: 0,
  motilityLocomotion: 0,
  growthRatePerception: 0,
  muscleDefinition: 0,
  frameSizing: 0,
  fatCoverDevelopment: 0,
  skeletalSymmetry: 0,
  overallNutritionalHealth: 0,
  bunkFeedAvailability: 0,
  rationSortingBehaviour: 0,
  waterQualityAccess: 0,
  forageQualityPerception: 0,

  overallGeneticReproductivePerformance: 0,
  overallGeneticQuality: 0,
  vaccinationCoverage: 0,
  vaccProtocolAdherence: 0,
  vaccHerdPenetration: 0,
  vaccTimingAccuracy: 0,
  vaccColdChainIntegrity: 0,
  biosecurityRating: 0,
  quarantineIntakeIsolation: 0,
  herdTrackingMovementLogs: 0,
  farmBoundaryPestControl: 0,
  sanitationVisitorControl: 0,
  dewormingPractice: 0,
  dewormingTiming: 0,
  dewormingRotation: 0,
  dewormingPrecision: 0,
  dewormingTargeted: 0,
  prudentAnthelmintic: 0,
  anthelminticClassSelection: 0,
  anthelminticAdminRoute: 0,
  anthelminticEquipmentCalib: 0,
  anthelminticWithholdingComp: 0,
  prudentAntibiotics: 0,
  antibioticPrescriptionControl: 0,
  antibioticDrugClassification: 0,
  antibioticTreatmentRecords: 0,
  antibioticCourseCompletion: 0,
  drugBoxManagement: 0,
  dbExpiryInventory: 0,
  dbStorageCleanliness: 0,
  dbSecurityAccess: 0,
  dbDisposalPractices: 0,
  cpdStaffControl: 0,
  cpdTrainingFrequency: 0,
  cpdProtocolAwareness: 0,
  cpdVetCollaboration: 0,
  cpdBenchmarkTracking: 0,
  recordsSatisfaction: 0,
  recordsTraceability: 0,
  recordAccessibilityUsage: 0,
  recordsTrainingEvidence: 0,
  maintainsBirth: false,
  maintainsMovements: false,
  maintainsHealth: false,
  maintainsMortalities: false,
  maintainsFeed: false,
  recordsOverrides: {},
  pregnancyOverrides: {},
};

export interface Profile {
  id: string;
  email: string;
  role: 'farmer' | 'admin' | 'worker';
  full_name?: string;
  farm_name?: string;
  created_at?: string;
  owner_first_name?: string;
  owner_last_name?: string;
  address?: string;
  location?: string;
  province?: string;
  phone_number?: string;
  farmer_id?: string;
  subscription_tier?: string;
  subscription_status?: string;
  subscription_billing_cycle?: string;
  subscription_expires_at?: string;
  over_limit_since?: string | null;
}

// --- PROVIDER COMPONENT ---

export const FarmDataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any>(null);
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const isDataLoadedRef = useRef(false);
  const [farmers, setFarmers] = useState<Profile[]>([]);
  const [selectedFarmer, setSelectedFarmer] = useState<Profile | null>(null);
  const [selectedProductionYear, setSelectedProductionYear] = useState<number>(2026);

  const [animals, setAnimals] = useState<Animal[]>(supabase ? [] : initialAnimals);
  const [healthRecords, setHealthRecords] = useState<HealthRecord[]>(supabase ? [] : initialHealthRecords);
  const [breedingRecords, setBreedingRecords] = useState<BreedingRecord[]>(supabase ? [] : initialBreedingRecords);
  const [pregnancyRecords, setPregnancyRecords] = useState<PregnancyRecord[]>(supabase ? [] : initialPregnancyRecords);
  const [feedRecords, setFeedRecords] = useState<FeedRecord[]>(supabase ? [] : initialFeedRecords);
  const [productionRecords, setProductionRecords] = useState<ProductionRecord[]>(supabase ? [] : initialProductionRecords);
  const [mortalityRecords, setMortalityRecords] = useState<MortalityRecord[]>(supabase ? [] : initialMortalityRecords);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(supabase ? [] : initialTransactions);
  const [farmInspection, setFarmInspection] = useState<FarmInspection>(emptyFarmInspection);
  const [bullBreedingRecords, setBullBreedingRecords] = useState<BullBreedingRecord[]>([]);
  const [animalWeights, setAnimalWeights] = useState<AnimalWeight[]>([]);
  const [drugs, setDrugs] = useState<Drug[]>(supabase ? [] : initialDrugs);
  const [feedInventory, setFeedInventory] = useState<FeedInventoryItem[]>(supabase ? [] : initialFeedInventory);
  const [farmEvents, setFarmEvents] = useState<FarmEvent[]>([]);
  const [todoList, setTodoList] = useState<TodoTask[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);


  // --- AUTHENTICATION & SESSION HANDLING ---

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoadingAuth(false);
      return;
    }

    const loadProfileWithExtras = async (prof: any): Promise<Profile> => {
      try {
        const extraDataStr = await AsyncStorage.getItem(`profile_extra_${prof.id}`);
        if (extraDataStr) {
          const extraData = JSON.parse(extraDataStr);
          return { ...prof, ...extraData } as Profile;
        }
      } catch (e) {
        console.error("Error loading profile extras from AsyncStorage:", e);
      }
      return prof as Profile;
    };

    const loadSession = async () => {
      setLoadingAuth(true);
      try {
        // Enforce a 3.5s timeout on getSession so slow network never hangs auth initialization
        const sessionPromise = client.auth.getSession();
        const timeoutPromise = new Promise<{ data: { session: null } }>((resolve) =>
          setTimeout(() => resolve({ data: { session: null } }), 3500)
        );
        const { data: { session: currentSession } } = await Promise.race([sessionPromise, timeoutPromise]);

        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        
        // Unblock auth loading immediately so the screen can render and redirect without freezing
        setLoadingAuth(false);
        
        if (currentSession?.user) {
          const userId = currentSession.user.id;

          // 1. First, instantly read cached profile & farmers from AsyncStorage for offline resilience
          try {
            const [cachedProfileStr, cachedFarmersStr, cachedFarmerIdStr, cachedYearStr] = await Promise.all([
              AsyncStorage.getItem(`@farm_cache_profile_${userId}`),
              AsyncStorage.getItem(`@farm_cache_farmers_${userId}`),
              AsyncStorage.getItem(`@farm_cache_selected_farmer_id_${userId}`),
              AsyncStorage.getItem(`@farm_cache_selected_year_${userId}`)
            ]);

            if (cachedProfileStr) {
              const cachedProf = JSON.parse(cachedProfileStr);
              setProfile(cachedProf);
              if (cachedProf.current_production_year) {
                setSelectedProductionYear(cachedProf.current_production_year);
              }
            }
            if (cachedYearStr) {
              setSelectedProductionYear(Number(cachedYearStr));
            }
            if (cachedFarmersStr) {
              const parsedFarmers = JSON.parse(cachedFarmersStr);
              setFarmers(parsedFarmers || []);
              if (parsedFarmers && parsedFarmers.length > 0) {
                if (cachedFarmerIdStr) {
                  const matched = parsedFarmers.find((f: any) => f.id === cachedFarmerIdStr);
                  setSelectedFarmer(matched || parsedFarmers[0]);
                } else {
                  setSelectedFarmer(parsedFarmers[0]);
                }
              }
            }
          } catch (cacheErr) {
            console.error("Error loading cached profile from AsyncStorage:", cacheErr);
          }

          // 2. In the background, fetch fresh profile from Supabase (with 4s timeout)
          try {
            const profilePromise = client
              .from('profiles')
              .select('*')
              .eq('id', userId)
              .maybeSingle();
            const profileTimeout = new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Profile fetch timeout')), 4000)
            );

            const { data: prof } = await Promise.race([profilePromise, profileTimeout]);
            
            if (prof) {
              const profWithExtras = await loadProfileWithExtras(prof);
              setProfile(profWithExtras);
              AsyncStorage.setItem(`@farm_cache_profile_${userId}`, JSON.stringify(profWithExtras)).catch(() => {});

              if (prof.current_production_year) {
                setSelectedProductionYear(prof.current_production_year);
              }
              if (prof.role === 'admin') {
                const { data: farmersData } = await client
                  .from('profiles')
                  .select('*')
                  .eq('role', 'farmer');
                const loadedFarmers = (farmersData as Profile[]) || [];
                setFarmers(loadedFarmers);
                AsyncStorage.setItem(`@farm_cache_farmers_${userId}`, JSON.stringify(loadedFarmers)).catch(() => {});

                if (loadedFarmers.length > 0) {
                  const cachedFarmerId = await AsyncStorage.getItem(`@farm_cache_selected_farmer_id_${userId}`);
                  const matched = cachedFarmerId ? loadedFarmers.find(f => f.id === cachedFarmerId) : null;
                  setSelectedFarmer(matched || loadedFarmers[0]);
                }
              }
            }
          } catch (profileErr) {
            console.warn("[FarmDataContext] Remote profile fetch failed/offline, using cached profile:", profileErr);
            setIsOffline(true);
          }
        }
      } catch (err) {
        console.error("Error loading session:", err);
      } finally {
        setLoadingAuth(false);
      }
    };

    loadSession();

    const { data: { subscription } } = client.auth.onAuthStateChange((event, currentSession) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      if (currentSession?.user) {
        const userId = currentSession.user.id;
        // Defer Supabase DB queries out of onAuthStateChange to avoid @supabase/supabase-js v2 auth-lock deadlock
        setTimeout(async () => {
          try {
            const { data: prof } = await client
              .from('profiles')
              .select('*')
              .eq('id', userId)
              .maybeSingle();
            if (prof) {
              const profWithExtras = await loadProfileWithExtras(prof);
              setProfile(profWithExtras);
              AsyncStorage.setItem(`@farm_cache_profile_${userId}`, JSON.stringify(profWithExtras)).catch(() => {});
              if (prof.current_production_year) {
                setSelectedProductionYear(prof.current_production_year);
              }
              if (prof.role === 'admin') {
                const { data: farmersData } = await client
                  .from('profiles')
                  .select('*')
                  .eq('role', 'farmer');
                const loadedFarmers = (farmersData as Profile[]) || [];
                setFarmers(loadedFarmers);
                AsyncStorage.setItem(`@farm_cache_farmers_${userId}`, JSON.stringify(loadedFarmers)).catch(() => {});
                setSelectedFarmer(prev => {
                  if (prev) return prev;
                  return (loadedFarmers.length > 0) ? loadedFarmers[0] : null;
                });
              } else {
                setFarmers([]);
                setSelectedFarmer(null);
              }
            }
          } catch (err) {
            console.error("Error on auth state change:", err);
          }
        }, 0);
      } else {
        setProfile(null);
        setFarmers([]);
        setSelectedFarmer(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const logout = async () => {
    // Clear auth states immediately to trigger redirect and clear user data
    setUser(null);
    setSession(null);
    setProfile(null);
    setFarmers([]);
    setSelectedFarmer(null);
    setIsOffline(false);
    setLastSyncTime(null);
    isDataLoadedRef.current = false;

    if (supabase) {
      supabase.auth.signOut().catch(err => {
        console.error("Error signing out from Supabase:", err);
      });
    }
  };

  const deleteAccount = async () => {
    if (supabase) {
      const { error } = await supabase.rpc('delete_user_account');
      if (error) {
        console.error("Error calling delete_user_account RPC:", error);
        throw error;
      }
    }
    await logout();
  };

  const handleSetSelectedFarmer = (farmer: Profile | null) => {
    setSelectedFarmer(farmer);
    if (user?.id) {
      if (farmer?.id) {
        AsyncStorage.setItem(`@farm_cache_selected_farmer_id_${user.id}`, farmer.id).catch(() => {});
      } else {
        AsyncStorage.removeItem(`@farm_cache_selected_farmer_id_${user.id}`).catch(() => {});
      }
    }
  };

  const handleSetSelectedProductionYear = (year: number) => {
    setSelectedProductionYear(year);
    if (targetUserId) {
      AsyncStorage.setItem(`@farm_cache_selected_year_${targetUserId}`, String(year)).catch(() => {});
    }
  };

  const targetUserId = profile?.role === 'admin' ? selectedFarmer?.id : (profile?.role === 'worker' ? profile?.farmer_id : user?.id);

  // --- FETCH SCORING RECORDS BY USER_ID (WITH OFFLINE CACHING) ---

  const loadData = async () => {
    if (!supabase) return;

    if (!targetUserId) {
      setLoadingData(false);
      return;
    }

    const yearlyKey = `@farm_cache_yearly_${targetUserId}_${selectedProductionYear}`;
    const generalKey = `@farm_cache_general_${targetUserId}`;

    // 1. Immediately read local cache from AsyncStorage so data appears with zero lag
    let foundCachedData = false;
    try {
      const [cachedYearlyStr, cachedGeneralStr] = await Promise.all([
        AsyncStorage.getItem(yearlyKey),
        AsyncStorage.getItem(generalKey)
      ]);

      if (cachedYearlyStr) {
        const yData = JSON.parse(cachedYearlyStr);
        if (Array.isArray(yData.animals)) setAnimals(yData.animals);
        if (Array.isArray(yData.healthRecords)) setHealthRecords(yData.healthRecords);
        if (Array.isArray(yData.breedingRecords)) setBreedingRecords(yData.breedingRecords);
        if (Array.isArray(yData.pregnancyRecords)) setPregnancyRecords(yData.pregnancyRecords);
        if (Array.isArray(yData.feedRecords)) setFeedRecords(yData.feedRecords);
        if (Array.isArray(yData.productionRecords)) setProductionRecords(yData.productionRecords);
        if (Array.isArray(yData.mortalityRecords)) setMortalityRecords(yData.mortalityRecords);
        if (Array.isArray(yData.transactions)) setTransactions(yData.transactions);
        if (Array.isArray(yData.bullBreedingRecords)) setBullBreedingRecords(yData.bullBreedingRecords);
        if (Array.isArray(yData.animalWeights)) setAnimalWeights(yData.animalWeights);
        if (yData.timestamp) setLastSyncTime(yData.timestamp);
        foundCachedData = true;
      }

      if (cachedGeneralStr) {
        const gData = JSON.parse(cachedGeneralStr);
        if (gData.farmInspection) setFarmInspection(gData.farmInspection);
        if (Array.isArray(gData.drugs)) setDrugs(gData.drugs);
        if (Array.isArray(gData.feedInventory)) setFeedInventory(gData.feedInventory);
        if (Array.isArray(gData.farmEvents)) setFarmEvents(gData.farmEvents);
        if (Array.isArray(gData.todoList)) setTodoList(gData.todoList);
        if (Array.isArray(gData.observations)) setObservations(gData.observations);
        if (gData.timestamp && !cachedYearlyStr) setLastSyncTime(gData.timestamp);
        foundCachedData = true;
      }
    } catch (readErr) {
      console.error("[FarmDataContext] Error reading local cache:", readErr);
    }

    if (foundCachedData) {
      setLoadingData(false);
      isDataLoadedRef.current = true;
    } else {
      setLoadingData(true);
    }

    // 2. Fetch fresh data from Supabase in background (with 8s timeout)
    try {
      console.log(`[FarmDataContext] Fetching remote tables for user_id: ${targetUserId}...`);
      
      const fetchPromise = Promise.all([
        supabase.from('animals').select('*').eq('user_id', targetUserId).eq('production_year', selectedProductionYear),
        supabase.from('health_records').select('*').eq('user_id', targetUserId).eq('production_year', selectedProductionYear),
        supabase.from('breeding_records').select('*').eq('user_id', targetUserId).eq('production_year', selectedProductionYear),
        supabase.from('pregnancy_records').select('*').eq('user_id', targetUserId).eq('production_year', selectedProductionYear),
        supabase.from('feed_records').select('*').eq('user_id', targetUserId).eq('production_year', selectedProductionYear),
        supabase.from('production_records').select('*').eq('user_id', targetUserId).eq('production_year', selectedProductionYear),
        supabase.from('mortality_records').select('*').eq('user_id', targetUserId).eq('production_year', selectedProductionYear),
        supabase.from('transaction_records').select('*').eq('user_id', targetUserId).eq('production_year', selectedProductionYear),
        supabase.from('farm_inspections').select('*').eq('user_id', targetUserId).maybeSingle(),
        supabase.from('bull_breeding_records').select('*').eq('user_id', targetUserId).eq('production_year', selectedProductionYear),
        supabase.from('animal_weights').select('*').eq('user_id', targetUserId).eq('production_year', selectedProductionYear),
        supabase.from('drugs').select('*').eq('user_id', targetUserId),
        supabase.from('feed_inventory').select('*').eq('user_id', targetUserId),
        supabase.from('farm_events').select('*').eq('user_id', targetUserId),
        supabase.from('todo_tasks').select('*').eq('user_id', targetUserId),
        supabase.from('observations').select('*').eq('user_id', targetUserId)
      ]);

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Network request timed out')), 8000)
      );

      const [
        { data: ani, error: aniErr },
        { data: hlth, error: hlthErr },
        { data: breed, error: breedErr },
        { data: preg, error: pregErr },
        { data: feed, error: feedErr },
        { data: prod, error: prodErr },
        { data: mort, error: mortErr },
        { data: txs, error: txsErr },
        { data: insp, error: inspErr },
        { data: bBreed, error: bBreedErr },
        { data: weights, error: weightsErr },
        { data: drgs, error: drgsErr },
        { data: feedInv, error: feedInvErr },
        { data: fEvts, error: fEvtsErr },
        { data: tTasks, error: tTasksErr },
        { data: obsvs, error: obsvsErr }
      ] = await Promise.race([fetchPromise, timeoutPromise]);

      const mappedAnimals = ani ? ani.map(mapAnimalFromDb) : [];
      const mappedHealth = hlth ? hlth.map(mapHealthFromDb) : [];
      const mappedBreeding = breed ? breed.map(mapBreedingFromDb) : [];
      const mappedPregnancy = preg ? preg.map(mapPregnancyFromDb) : [];
      const mappedFeed = feed ? feed.map(mapFeedFromDb) : [];
      const mappedProduction = prod ? prod.map(mapProductionFromDb) : [];
      const mappedMortality = mort ? mort.map(mapMortalityFromDb) : [];
      const mappedTransactions = txs ? txs.map(mapTransactionFromDb) : [];
      const mappedBullBreeding = bBreed ? bBreed.map(mapBullBreedingFromDb) : [];
      const mappedWeights = weights ? weights.map(mapWeightFromDb) : [];

      const isDemo = targetUserId === '76408c11-021a-4fdd-a17c-6b90065182b7';
      const defaultInspection = isDemo ? initialFarmInspection : emptyFarmInspection;
      let finalInspection = defaultInspection;
      if (insp && insp.data) {
        finalInspection = {
          ...(insp.data as FarmInspection),
          updatedAt: insp.updated_at || insp.created_at
        };
      } else if (!inspErr) {
        Promise.resolve(
          supabase.from('farm_inspections').insert({
            user_id: targetUserId,
            data: defaultInspection
          })
        ).catch((e: any) => console.error("Error inserting default farm inspection:", e));
      }

      const mappedDrugs = drgs ? drgs.map(mapDrugFromDb) : [];
      const mappedFeedInv = feedInv ? feedInv.map(mapFeedInventoryFromDb) : [];
      const mappedFarmEvents = fEvts ? fEvts.map(mapFarmEventFromDb) : [];
      const mappedTodoList = tTasks ? tTasks.map(mapTodoFromDb) : [];
      const mappedObservations = obsvs ? obsvs.map(mapObservationFromDb) : [];

      // Update state with fresh DB data
      if (!aniErr && ani) setAnimals(mappedAnimals);
      if (!hlthErr && hlth) setHealthRecords(mappedHealth);
      if (!breedErr && breed) setBreedingRecords(mappedBreeding);
      if (!pregErr && preg) setPregnancyRecords(mappedPregnancy);
      if (!feedErr && feed) setFeedRecords(mappedFeed);
      if (!prodErr && prod) setProductionRecords(mappedProduction);
      if (!mortErr && mort) setMortalityRecords(mappedMortality);
      if (!txsErr && txs) setTransactions(mappedTransactions);
      if (!bBreedErr && bBreed) setBullBreedingRecords(mappedBullBreeding);
      if (!weightsErr && weights) setAnimalWeights(mappedWeights);
      if (!inspErr) setFarmInspection(finalInspection);
      if (!drgsErr && drgs) setDrugs(mappedDrugs);
      if (!feedInvErr && feedInv) setFeedInventory(mappedFeedInv);
      if (!fEvtsErr && fEvts) setFarmEvents(mappedFarmEvents);
      if (!tTasksErr && tTasks) setTodoList(mappedTodoList);
      if (!obsvsErr && obsvs) setObservations(mappedObservations);

      const nowIso = new Date().toISOString();
      setLastSyncTime(nowIso);
      setIsOffline(false);
      isDataLoadedRef.current = true;

      // Save fresh data to local AsyncStorage cache
      const yearlyPayload = {
        animals: mappedAnimals,
        healthRecords: mappedHealth,
        breedingRecords: mappedBreeding,
        pregnancyRecords: mappedPregnancy,
        feedRecords: mappedFeed,
        productionRecords: mappedProduction,
        mortalityRecords: mappedMortality,
        transactions: mappedTransactions,
        bullBreedingRecords: mappedBullBreeding,
        animalWeights: mappedWeights,
        timestamp: nowIso
      };

      const generalPayload = {
        farmInspection: finalInspection,
        drugs: mappedDrugs,
        feedInventory: mappedFeedInv,
        farmEvents: mappedFarmEvents,
        todoList: mappedTodoList,
        observations: mappedObservations,
        timestamp: nowIso
      };

      await Promise.all([
        AsyncStorage.setItem(yearlyKey, JSON.stringify(yearlyPayload)),
        AsyncStorage.setItem(generalKey, JSON.stringify(generalPayload))
      ]);

      console.log(`[FarmDataContext] Local cache updated successfully for ${targetUserId}`);
    } catch (netErr) {
      console.warn("[FarmDataContext] Network request failed or device offline. Working with local cache:", netErr);
      setIsOffline(true);
      isDataLoadedRef.current = true;
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [targetUserId, selectedProductionYear]);

  // Debounced auto-save to AsyncStorage whenever collections are modified locally
  useEffect(() => {
    if (!targetUserId || !isDataLoadedRef.current) return;

    const timeout = setTimeout(() => {
      const yearlyKey = `@farm_cache_yearly_${targetUserId}_${selectedProductionYear}`;
      const payload = {
        animals,
        healthRecords,
        breedingRecords,
        pregnancyRecords,
        feedRecords,
        productionRecords,
        mortalityRecords,
        transactions,
        bullBreedingRecords,
        animalWeights,
        timestamp: lastSyncTime || new Date().toISOString()
      };
      AsyncStorage.setItem(yearlyKey, JSON.stringify(payload)).catch(err => {
        console.error("Error auto-saving yearly cache:", err);
      });
    }, 500);

    return () => clearTimeout(timeout);
  }, [
    animals,
    healthRecords,
    breedingRecords,
    pregnancyRecords,
    feedRecords,
    productionRecords,
    mortalityRecords,
    transactions,
    bullBreedingRecords,
    animalWeights
  ]);

  useEffect(() => {
    if (!targetUserId || !isDataLoadedRef.current) return;

    const timeout = setTimeout(() => {
      const generalKey = `@farm_cache_general_${targetUserId}`;
      const payload = {
        farmInspection,
        drugs,
        feedInventory,
        farmEvents,
        todoList,
        observations,
        timestamp: lastSyncTime || new Date().toISOString()
      };
      AsyncStorage.setItem(generalKey, JSON.stringify(payload)).catch(err => {
        console.error("Error auto-saving general cache:", err);
      });
    }, 500);

    return () => clearTimeout(timeout);
  }, [
    farmInspection,
    drugs,
    feedInventory,
    farmEvents,
    todoList,
    observations
  ]);

  const refreshData = async () => {
    await loadData();
  };

  // --- ADD ACTIONS ---

  const addAnimal = async (animal: Omit<Animal, 'id'>) => {
    if (profile?.role !== 'admin') {
      const tier = getEffectivePlanTier(profile);
      const maxAllowed = PLAN_LIMITS[tier].maxAnimals;
      if (Number.isFinite(maxAllowed) && animals.length >= maxAllowed) {
        throw new Error(
          `Herd limit reached (${maxAllowed} animals max on ${PLAN_LIMITS[tier].name}). Please upgrade your subscription to add more animals.`
        );
      }
    }
    if (!supabase) {
      const newId = (animals.length + 1).toString();
      setAnimals(prev => [...prev, { ...animal, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      tag: animal.tag,
      age: animal.age,
      date_of_birth: animal.dateOfBirth || null,
      breed: animal.breed,
      sex: animal.sex,
      stock_type: animal.stockType,
      source: animal.source,
      weight: animal.weight,
      previous_weight: animal.previousWeight,
      days_between_weights: animal.daysBetweenWeights,
      bcs: animal.bcs,
      is_breeding_cow: animal.isBreedingCow,
      birth_weight: animal.birthWeight,
      sire: animal.sire,
      dam: animal.dam,
      date_of_weaning: animal.dateOfWeaning || null,
      weaning_weight: animal.weaningWeight != null ? Number(animal.weaningWeight) : null,
      description: animal.description,
      weight_30day: animal.weight30day != null ? Number(animal.weight30day) : null,
      weight_100day: animal.weight100day != null ? Number(animal.weight100day) : null,
      weight_1week_post_weaning: animal.weight1weekPostWeaning != null ? Number(animal.weight1weekPostWeaning) : null,
      weight_6months_post_weaning: animal.weight6monthsPostWeaning != null ? Number(animal.weight6monthsPostWeaning) : null,
      calf_status: animal.calfStatus || null,
      pre_weaning_mortality: animal.preWeaningMortality ?? false,
      user_id: targetUserId,
      production_year: selectedProductionYear,
    };
    try {
      const { data: existing } = await supabase
        .from('animals')
        .select('id')
        .eq('user_id', targetUserId)
        .eq('production_year', selectedProductionYear)
        .ilike('tag', animal.tag.trim())
        .limit(1)
        .maybeSingle();

      if (existing) {
        // Animal already exists in DB, perform update instead
        const { data, error } = await supabase
          .from('animals')
          .update(dbData)
          .eq('id', existing.id)
          .select()
          .single();
        
        if (error) throw error;
        if (data) {
          setAnimals(prev => {
            const existsInLocal = prev.some(a => a.id === data.id);
            if (existsInLocal) {
              return prev.map(a => a.id === data.id ? mapAnimalFromDb(data) : a);
            } else {
              return [...prev, mapAnimalFromDb(data)];
            }
          });
        }
        return;
      }

      const { data, error } = await supabase
        .from('animals')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setAnimals(prev => [...prev, mapAnimalFromDb(data)]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addAnimal, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setAnimals(prev => {
        const idx = prev.findIndex(a => a.tag.toLowerCase() === animal.tag.toLowerCase());
        if (idx >= 0) {
          const list = [...prev];
          list[idx] = { ...list[idx], ...animal };
          return list;
        }
        return [...prev, { ...animal, id: fallbackId }];
      });
    }
  };

  const deleteAnimal = async (tag: string) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      if (!targetUserId) throw new Error("No active farmer selected");
      const { error } = await supabase
        .from('animals')
        .delete()
        .eq('tag', tag)
        .eq('user_id', targetUserId)
        .eq('production_year', selectedProductionYear);

      if (error) throw error;
      setAnimals(prev => prev.filter(a => a.tag.toLowerCase() !== tag.toLowerCase()));
    } catch (error) {
      console.error('Error deleting animal from Supabase:', error);
      // Fallback
      setAnimals(prev => prev.filter(a => a.tag.toLowerCase() !== tag.toLowerCase()));
    }
  };

  const addHealthRecord = async (record: Omit<HealthRecord, 'id'>) => {
    if (!supabase) {
      const newId = (healthRecords.length + 1).toString();
      setHealthRecords(prev => [...prev, { ...record, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      animal_tag: record.animalId,
      date: record.date,
      treatment: record.treatment,
      withdrawal_period: record.withdrawalPeriod || null,
      pregnancy_safe: record.pregnancySafe || null,
      status: record.status,
      user_id: targetUserId,
      special_notes: record.specialNotes || null,
      done_by: record.doneBy || null,
      production_year: selectedProductionYear,
    };
    try {
      const { data, error } = await supabase
        .from('health_records')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setHealthRecords(prev => [...prev, mapHealthFromDb(data)]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addHealthRecord, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setHealthRecords(prev => [...prev, { ...record, id: fallbackId }]);
    }
  };

  const syncPregnancyRecord = async (breedingData: Omit<BreedingRecord, 'id'>) => {
    if (breedingData.breedingStatus !== 'Confirmed Pregnant') return;
    if (!supabase || !targetUserId) return;

    // Check if one already exists
    const dateToCheck = breedingData.servicedDate || breedingData.heatDetectionDate;
    const existing = pregnancyRecords.find(p => p.cowEarTag === breedingData.earTagNumber && p.lastServiceDate === dateToCheck);
    if (existing) return;

    const pregnancyPayload = {
      user_id: targetUserId,
      cow_ear_tag: breedingData.earTagNumber,
      body_condition_score: breedingData.bodyConditionScore || null,
      last_service_date: dateToCheck,
      first_trimester_pd: 'Not Tested',
      second_trimester_pd: 'Not Tested',
      third_trimester_pd: 'Not Tested',
      gestation_period: 283,
      average_bcs: breedingData.bodyConditionScore || null,
      production_year: selectedProductionYear
    };

    try {
      const { data, error } = await supabase.from('pregnancy_records').insert(pregnancyPayload).select().single();
      if (!error && data) {
        setPregnancyRecords(prev => [...prev, mapPregnancyFromDb(data)]);
      }
    } catch (e) {
      console.error('Failed to sync pregnancy record:', e);
    }
  };

  const addBreedingRecord = async (record: Omit<BreedingRecord, 'id'>) => {
    if (!supabase) {
      const newId = (breedingRecords.length + 1).toString();
      setBreedingRecords(prev => [...prev, { ...record, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      ear_tag_number: record.earTagNumber,
      stock_type: record.stockType,
      body_condition_score: record.bodyConditionScore,
      heat_detection_date: record.heatDetectionDate,
      observer: record.observer,
      serviced_date: record.servicedDate || null,
      breeding_status: record.breedingStatus,
      breeding_method: record.breedingMethod || null,
      ai_technician: record.aiTechnician || null,
      sire_id: record.sireId || null,
      straw_id: record.strawId || null,
      semen_viability: record.semenViability || null,
      return_to_heat_date_1: record.returnToHeatDate1 || null,
      date_served_2: record.dateServed2 || null,
      breeding_method_2: record.breedingMethod2 || null,
      sire_used_2: record.sireUsed2 || null,
      return_to_heat_date_2: record.returnToHeatDate2 || null,
      user_id: targetUserId,
      production_year: selectedProductionYear,
    };
    try {
      const { data, error } = await supabase
        .from('breeding_records')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setBreedingRecords(prev => [...prev, mapBreedingFromDb(data)]);
      }

      if (record.breedingStatus === 'Confirmed Pregnant') {
        await syncPregnancyRecord(record);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addBreedingRecord, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setBreedingRecords(prev => [...prev, { ...record, id: fallbackId }]);
    }
  };

  const addPregnancyRecord = async (record: Omit<PregnancyRecord, 'id'>) => {
    if (!supabase) {
      const newId = (pregnancyRecords.length + 1).toString();
      setPregnancyRecords(prev => [...prev, { ...record, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      cow_ear_tag: record.cowEarTag,
      body_condition_score: record.bodyConditionScore,
      last_service_date: record.lastServiceDate,
      first_trimester_pd: record.firstTrimesterPD,
      second_trimester_pd: record.secondTrimesterPD,
      third_trimester_pd: record.thirdTrimesterPD,
      gestation_period: record.gestationPeriod,
      expected_calving_date: record.expectedCalvingDate || null,
      actual_calving_date: record.actualCalvingDate || null,
      calf_id: record.calfId || null,
      calf_sex: record.calfSex || null,
      delivery_type: record.deliveryType || null,
      average_bcs: record.averageBCS,
      expected_return_to_heat_date: record.expectedReturnToHeatDate || null,
      actual_first_heat_date: record.actualFirstHeatDate || null,
      expected_second_heat_date: record.expectedSecondHeatDate || null,
      actual_second_heat_date: record.actualSecondHeatDate || null,
      user_id: targetUserId,
      production_year: selectedProductionYear,
    };
    try {
      const { data, error } = await supabase
        .from('pregnancy_records')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setPregnancyRecords(prev => [...prev, mapPregnancyFromDb(data)]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addPregnancyRecord, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setPregnancyRecords(prev => [...prev, { ...record, id: fallbackId }]);
    }
  };

  const addFeedRecord = async (record: Omit<FeedRecord, 'id'>) => {
    if (!supabase) {
      const newId = (feedRecords.length + 1).toString();
      setFeedRecords(prev => [...prev, { ...record, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      animal_group: record.animalGroup,
      feed_type: record.feedType,
      quantity_consumed: record.quantityConsumed,
      cost_per_kg: record.costPerKg,
      date: record.date,
      user_id: targetUserId,
      production_year: selectedProductionYear,
    };
    try {
      const { data, error } = await supabase
        .from('feed_records')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setFeedRecords(prev => [...prev, mapFeedFromDb(data)]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addFeedRecord, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setFeedRecords(prev => [...prev, { ...record, id: fallbackId }]);
    }
  };

  const addProductionRecord = async (record: Omit<ProductionRecord, 'id'>) => {
    if (!supabase) {
      const newId = (productionRecords.length + 1).toString();
      setProductionRecords(prev => [...prev, { ...record, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      animal_tag: record.animalId,
      type: record.type,
      quantity: record.quantity,
      date: record.date,
      user_id: targetUserId,
      production_year: selectedProductionYear,
    };
    try {
      const { data, error } = await supabase
        .from('production_records')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setProductionRecords(prev => [...prev, mapProductionFromDb(data)]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addProductionRecord, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setProductionRecords(prev => [...prev, { ...record, id: fallbackId }]);
    }
  };

  const addMortalityRecord = async (record: Omit<MortalityRecord, 'id'>) => {
    if (!supabase) {
      const newId = (mortalityRecords.length + 1).toString();
      setMortalityRecords(prev => [...prev, { ...record, id: newId }]);
      setAnimals(prev => prev.filter(a => a.tag.toLowerCase() !== record.animalId.toLowerCase()));
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      animal_tag: record.animalId,
      date: record.date,
      cause: record.cause,
      description: record.description || null,
      observer: record.observer || null,
      is_pre_weaning: record.isPreWeaning,
      user_id: targetUserId,
      production_year: selectedProductionYear,
    };
    try {
      const { data, error } = await supabase
        .from('mortality_records')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setMortalityRecords(prev => [...prev, mapMortalityFromDb(data)]);

        // Delete from supabase animals table
        const { error: delErr } = await supabase
          .from('animals')
          .delete()
          .eq('tag', record.animalId)
          .eq('user_id', targetUserId)
          .eq('production_year', selectedProductionYear);
        if (delErr) console.warn("Error deleting dead animal from database:", delErr);

        // Delete from local state
        setAnimals(prev => prev.filter(a => a.tag.toLowerCase() !== record.animalId.toLowerCase()));
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addMortalityRecord, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setMortalityRecords(prev => [...prev, { ...record, id: fallbackId }]);
      setAnimals(prev => prev.filter(a => a.tag.toLowerCase() !== record.animalId.toLowerCase()));
    }
  };

  const addTransaction = async (record: Omit<TransactionRecord, 'id'>) => {
    if (!supabase) {
      const newId = (transactions.length + 1).toString();
      setTransactions(prev => [...prev, { ...record, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      date: record.date,
      description: record.description,
      amount: record.amount,
      type: record.type,
      user_id: targetUserId,
      production_year: selectedProductionYear,
    };
    try {
      const { data, error } = await supabase
        .from('transaction_records')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setTransactions(prev => [...prev, mapTransactionFromDb(data)]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addTransaction, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setTransactions(prev => [...prev, { ...record, id: fallbackId }]);
    }
  };

  const addBullBreedingRecord = async (record: Omit<BullBreedingRecord, 'id'>) => {
    if (!supabase) {
      const newId = (bullBreedingRecords.length + 1).toString();
      setBullBreedingRecords(prev => [...prev, { ...record, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      bull_id: record.bullId,
      date: record.date,
      age: record.age,
      pe: record.pe,
      sperm_motility: record.spermMotility,
      sperm_morphology: record.spermMorphology,
      scrotal: record.scrotal,
      libido: record.libido,
      score: record.score,
      classification: record.classification,
      user_id: targetUserId,
      production_year: selectedProductionYear,
    };
    try {
      const { data, error } = await supabase
        .from('bull_breeding_records')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setBullBreedingRecords(prev => [...prev, mapBullBreedingFromDb(data)]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addBullBreedingRecord, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setBullBreedingRecords(prev => [...prev, { ...record, id: fallbackId }]);
    }
  };

  const updateBullBreedingRecord = async (id: string, record: Partial<Omit<BullBreedingRecord, 'id'>>) => {
    if (!supabase) {
      setBullBreedingRecords(prev => prev.map(r => r.id === id ? { ...r, ...record } as BullBreedingRecord : r));
      return;
    }
    const dbData: any = {};
    if (record.bullId !== undefined) dbData.bull_id = record.bullId;
    if (record.date !== undefined) dbData.date = record.date;
    if (record.age !== undefined) dbData.age = record.age;
    if (record.pe !== undefined) dbData.pe = record.pe;
    if (record.spermMotility !== undefined) dbData.sperm_motility = record.spermMotility;
    if (record.spermMorphology !== undefined) dbData.sperm_morphology = record.spermMorphology;
    if (record.scrotal !== undefined) dbData.scrotal = record.scrotal;
    if (record.libido !== undefined) dbData.libido = record.libido;
    if (record.score !== undefined) dbData.score = record.score;
    if (record.classification !== undefined) dbData.classification = record.classification;

    try {
      const { data, error } = await supabase
        .from('bull_breeding_records')
        .update(dbData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setBullBreedingRecords(prev => prev.map(r => r.id === id ? mapBullBreedingFromDb(data) : r));
      }
    } catch (error) {
      console.error('Error updating bull breeding record in Supabase:', error);
      // Fallback: update local state only
      setBullBreedingRecords(prev => prev.map(r => r.id === id ? { ...r, ...record } as BullBreedingRecord : r));
    }
  };

  const deleteBullBreedingRecord = async (id: string) => {
    if (!supabase) {
      setBullBreedingRecords(prev => prev.filter(r => r.id !== id));
      return;
    }
    try {
      const { error } = await supabase
        .from('bull_breeding_records')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setBullBreedingRecords(prev => prev.filter(r => r.id !== id));
    } catch (error) {
      console.error('Error deleting bull breeding record:', error);
      // Fallback
      setBullBreedingRecords(prev => prev.filter(r => r.id !== id));
    }
  };

  const addDrug = async (record: Omit<Drug, 'id'>) => {
    const today = new Date().toISOString().split('T')[0];
    if (!supabase) {
      const newId = (drugs.length + 1).toString();
      setDrugs(prev => [...prev, { ...record, id: newId, lastUpdated: today }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      drug_class: record.drugClass,
      type: record.type,
      name: record.name,
      withdrawal_period: record.withdrawalPeriod,
      pregnancy_safe: record.pregnancySafe,
      stock_status: record.stockStatus,
      expiry_date: record.expiryDate,
      user_id: targetUserId,
    };
    try {
      const { data, error } = await supabase
        .from('drugs')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        // Inject today's date as lastUpdated since DB may not have the column yet
        setDrugs(prev => [...prev, { ...mapDrugFromDb(data), lastUpdated: today }]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addDrug, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setDrugs(prev => [...prev, { ...record, id: fallbackId, lastUpdated: today }]);
    }
  };

  const updateDrug = async (id: string, updates: Partial<Drug>) => {
    const today = new Date().toISOString().split('T')[0];
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const dbUpdates: any = {};
      if (updates.drugClass !== undefined) dbUpdates.drug_class = updates.drugClass;
      if (updates.type !== undefined) dbUpdates.type = updates.type;
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.withdrawalPeriod !== undefined) dbUpdates.withdrawal_period = updates.withdrawalPeriod;
      if (updates.pregnancySafe !== undefined) dbUpdates.pregnancy_safe = updates.pregnancySafe;
      if (updates.stockStatus !== undefined) dbUpdates.stock_status = updates.stockStatus;
      if (updates.expiryDate !== undefined) dbUpdates.expiry_date = updates.expiryDate;

      const { data, error } = await supabase
        .from('drugs')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        // Inject today's date as lastUpdated since DB may not have the column yet
        setDrugs(prev => prev.map(d => d.id === id ? { ...mapDrugFromDb(data), lastUpdated: today } : d));
      }
    } catch (error) {
      console.error('Error updating drug in Supabase:', error);
      // Fallback: update local state only
      setDrugs(prev => prev.map(d => d.id === id ? { ...d, ...updates, lastUpdated: today } : d));
    }
  };

  const deleteDrug = async (id: string) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const { error } = await supabase
        .from('drugs')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setDrugs(prev => prev.filter(d => d.id !== id));
    } catch (error) {
      console.error('Error deleting drug from Supabase:', error);
      // Fallback
      setDrugs(prev => prev.filter(d => d.id !== id));
    }
  };

  const addFeedInventoryItem = async (record: Omit<FeedInventoryItem, 'id'>) => {
    if (!supabase) {
      const newId = (feedInventory.length + 1).toString();
      setFeedInventory(prev => [...prev, { ...record, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      name: record.name,
      type: record.type,
      quantity: record.quantity,
      unit: record.unit,
      supplier: record.supplier,
      last_updated: record.lastUpdated,
      status: record.status,
      user_id: targetUserId,
    };
    try {
      const { data, error } = await supabase
        .from('feed_inventory')
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setFeedInventory(prev => [...prev, mapFeedInventoryFromDb(data)]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addFeedInventoryItem, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setFeedInventory(prev => [...prev, { ...record, id: fallbackId }]);
    }
  };

  const updateFeedInventoryItem = async (id: string, updates: Partial<FeedInventoryItem>) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const dbUpdates: any = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.type !== undefined) dbUpdates.type = updates.type;
      if (updates.quantity !== undefined) dbUpdates.quantity = updates.quantity;
      if (updates.unit !== undefined) dbUpdates.unit = updates.unit;
      if (updates.supplier !== undefined) dbUpdates.supplier = updates.supplier;
      if (updates.lastUpdated !== undefined) dbUpdates.last_updated = updates.lastUpdated;
      if (updates.status !== undefined) dbUpdates.status = updates.status;

      const { data, error } = await supabase
        .from('feed_inventory')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setFeedInventory(prev => prev.map(f => f.id === id ? mapFeedInventoryFromDb(data) : f));
      }
    } catch (error) {
      console.error('Error updating feed inventory item in Supabase:', error);
      // Fallback
      setFeedInventory(prev => prev.map(f => f.id === id ? { ...f, ...updates } : f));
    }
  };

  const deleteFeedInventoryItem = async (id: string) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const { error } = await supabase
        .from('feed_inventory')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setFeedInventory(prev => prev.filter(f => f.id !== id));
    } catch (error) {
      console.error('Error deleting feed inventory item from Supabase:', error);
      // Fallback
    }
  };

  const updateHealthRecord = async (id: string, updates: Partial<HealthRecord>) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const dbUpdates: any = {};
      if (updates.animalId !== undefined) dbUpdates.animal_tag = updates.animalId;
      if (updates.date !== undefined) dbUpdates.date = updates.date;
      if (updates.treatment !== undefined) dbUpdates.treatment = updates.treatment;
      if (updates.withdrawalPeriod !== undefined) dbUpdates.withdrawal_period = updates.withdrawalPeriod;
      if (updates.pregnancySafe !== undefined) dbUpdates.pregnancy_safe = updates.pregnancySafe;
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.specialNotes !== undefined) dbUpdates.special_notes = updates.specialNotes;
      if (updates.doneBy !== undefined) dbUpdates.done_by = updates.doneBy;

      const { data, error } = await supabase
        .from('health_records')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setHealthRecords(prev => prev.map(h => h.id === id ? mapHealthFromDb(data) : h));
      }
    } catch (error) {
      console.error('Error updating health record in Supabase:', error);
      setHealthRecords(prev => prev.map(h => h.id === id ? { ...h, ...updates } : h));
    }
  };

  const updateBreedingRecord = async (id: string, updates: Partial<BreedingRecord>) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const dbUpdates: any = {};
      if (updates.earTagNumber !== undefined) dbUpdates.ear_tag_number = updates.earTagNumber;
      if (updates.stockType !== undefined) dbUpdates.stock_type = updates.stockType;
      if (updates.bodyConditionScore !== undefined) dbUpdates.body_condition_score = updates.bodyConditionScore;
      if (updates.heatDetectionDate !== undefined) dbUpdates.heat_detection_date = updates.heatDetectionDate;
      if (updates.observer !== undefined) dbUpdates.observer = updates.observer;
      if (updates.servicedDate !== undefined) dbUpdates.serviced_date = updates.servicedDate;
      if (updates.breedingStatus !== undefined) dbUpdates.breeding_status = updates.breedingStatus;
      if (updates.breedingMethod !== undefined) dbUpdates.breeding_method = updates.breedingMethod;
      if (updates.aiTechnician !== undefined) dbUpdates.ai_technician = updates.aiTechnician;
      if (updates.sireId !== undefined) dbUpdates.sire_id = updates.sireId;
      if (updates.strawId !== undefined) dbUpdates.straw_id = updates.strawId;
      if (updates.semenViability !== undefined) dbUpdates.semen_viability = updates.semenViability;
      if (updates.returnToHeatDate1 !== undefined) dbUpdates.return_to_heat_date_1 = updates.returnToHeatDate1;
      if (updates.dateServed2 !== undefined) dbUpdates.date_served_2 = updates.dateServed2;
      if (updates.breedingMethod2 !== undefined) dbUpdates.breeding_method_2 = updates.breedingMethod2;
      if (updates.sireUsed2 !== undefined) dbUpdates.sire_used_2 = updates.sireUsed2;
      if (updates.returnToHeatDate2 !== undefined) dbUpdates.return_to_heat_date_2 = updates.returnToHeatDate2;

      const { data, error } = await supabase
        .from('breeding_records')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setBreedingRecords(prev => prev.map(b => b.id === id ? mapBreedingFromDb(data) : b));
      }
    } catch (error) {
      console.error('Error updating breeding record in Supabase:', error);
      setBreedingRecords(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
    }
    
    // Sync if confirmed pregnant
    if (updates.breedingStatus === 'Confirmed Pregnant') {
      const currentRecord = breedingRecords.find(b => b.id === id);
      if (currentRecord) {
        await syncPregnancyRecord({ ...currentRecord, ...updates });
      }
    }
  };

  const updatePregnancyRecord = async (id: string, updates: Partial<PregnancyRecord>) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const dbUpdates: any = {};
      if (updates.cowEarTag !== undefined) dbUpdates.cow_ear_tag = updates.cowEarTag;
      if (updates.bodyConditionScore !== undefined) dbUpdates.body_condition_score = updates.bodyConditionScore;
      if (updates.lastServiceDate !== undefined) dbUpdates.last_service_date = updates.lastServiceDate;
      if (updates.firstTrimesterPD !== undefined) dbUpdates.first_trimester_pd = updates.firstTrimesterPD;
      if (updates.secondTrimesterPD !== undefined) dbUpdates.second_trimester_pd = updates.secondTrimesterPD;
      if (updates.thirdTrimesterPD !== undefined) dbUpdates.third_trimester_pd = updates.thirdTrimesterPD;
      if (updates.gestationPeriod !== undefined) dbUpdates.gestation_period = updates.gestationPeriod;
      if (updates.expectedCalvingDate !== undefined) dbUpdates.expected_calving_date = updates.expectedCalvingDate;
      if (updates.actualCalvingDate !== undefined) dbUpdates.actual_calving_date = updates.actualCalvingDate;
      if (updates.calfId !== undefined) dbUpdates.calf_id = updates.calfId;
      if (updates.calfSex !== undefined) dbUpdates.calf_sex = updates.calfSex;
      if (updates.deliveryType !== undefined) dbUpdates.delivery_type = updates.deliveryType;
      if (updates.averageBCS !== undefined) dbUpdates.average_bcs = updates.averageBCS;
      if (updates.expectedReturnToHeatDate !== undefined) dbUpdates.expected_return_to_heat_date = updates.expectedReturnToHeatDate;
      if (updates.actualFirstHeatDate !== undefined) dbUpdates.actual_first_heat_date = updates.actualFirstHeatDate;
      if (updates.expectedSecondHeatDate !== undefined) dbUpdates.expected_second_heat_date = updates.expectedSecondHeatDate;
      if (updates.actualSecondHeatDate !== undefined) dbUpdates.actual_second_heat_date = updates.actualSecondHeatDate;

      const { data, error } = await supabase
        .from('pregnancy_records')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setPregnancyRecords(prev => prev.map(p => p.id === id ? mapPregnancyFromDb(data) : p));
      }
    } catch (error) {
      console.error('Error updating pregnancy record in Supabase:', error);
      setPregnancyRecords(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    }
  };

  const updateMortalityRecord = async (id: string, updates: Partial<MortalityRecord>) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const dbUpdates: any = {};
      if (updates.animalId !== undefined) dbUpdates.animal_tag = updates.animalId;
      if (updates.date !== undefined) dbUpdates.date = updates.date;
      if (updates.cause !== undefined) dbUpdates.cause = updates.cause;
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.observer !== undefined) dbUpdates.observer = updates.observer;
      if (updates.isPreWeaning !== undefined) dbUpdates.is_pre_weaning = updates.isPreWeaning;

      const { data, error } = await supabase
        .from('mortality_records')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setMortalityRecords(prev => prev.map(m => m.id === id ? mapMortalityFromDb(data) : m));
      }
    } catch (error) {
      console.error('Error updating mortality record in Supabase:', error);
      setMortalityRecords(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
    }
  };

  const deleteMortalityRecord = async (id: string) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const { error } = await supabase
        .from('mortality_records')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setMortalityRecords(prev => prev.filter(m => m.id !== id));
    } catch (error) {
      console.error('Error deleting mortality record in Supabase:', error);
      setMortalityRecords(prev => prev.filter(m => m.id !== id));
    }
  };

  const updateTransaction = async (id: string, updates: Partial<TransactionRecord>) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const dbUpdates: any = {};
      if (updates.date !== undefined) dbUpdates.date = updates.date;
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
      if (updates.type !== undefined) dbUpdates.type = updates.type;

      const { data, error } = await supabase
        .from('transaction_records')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setTransactions(prev => prev.map(t => t.id === id ? mapTransactionFromDb(data) : t));
      }
    } catch (error) {
      console.error('Error updating transaction in Supabase:', error);
      setTransactions(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
    }
  };

  const deleteTransaction = async (id: string) => {
    try {
      if (!supabase) {
        setTransactions(prev => prev.filter(t => t.id !== id));
        return;
      }
      const { error } = await supabase
        .from('transaction_records')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setTransactions(prev => prev.filter(t => t.id !== id));
    } catch (error) {
      console.error('Error deleting transaction from Supabase:', error);
      // Fallback
      setTransactions(prev => prev.filter(t => t.id !== id));
    }
  };

  const isMissingRepeatColumnError = (err: any) => {
    const msg = String(err?.message || '').toLowerCase();
    return msg.includes('repeat_rule');
  };

  const insertWithRepeatFallback = async (
    table: 'farm_events' | 'todo_tasks' | 'observations',
    dbData: Record<string, any>,
    repeat?: RecurrenceRule
  ) => {
    const payload =
      repeat && repeat.frequency !== 'none'
        ? { ...dbData, repeat_rule: repeat }
        : dbData;

    const { data, error } = await supabase!.from(table).insert(payload).select().single();
    if (!error) return { data, repeatPersisted: true };

    if (payload.repeat_rule !== undefined && isMissingRepeatColumnError(error)) {
      console.warn(`[FarmDataContext] ${table}.repeat_rule missing in DB; saving without repeat_rule.`);
      const retry = await supabase!.from(table).insert(dbData).select().single();
      if (retry.error) throw retry.error;
      return { data: retry.data, repeatPersisted: false };
    }
    throw error;
  };

  const updateWithRepeatFallback = async (
    table: 'farm_events' | 'todo_tasks' | 'observations',
    id: string,
    dbUpdates: Record<string, any>,
    repeat?: RecurrenceRule
  ) => {
    const payload =
      repeat !== undefined
        ? { ...dbUpdates, repeat_rule: repeat.frequency === 'none' ? null : repeat }
        : dbUpdates;

    const { data, error } = await supabase!
      .from(table)
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    if (!error) return { data, repeatPersisted: true };

    if (payload.repeat_rule !== undefined && isMissingRepeatColumnError(error)) {
      console.warn(`[FarmDataContext] ${table}.repeat_rule missing in DB; updating without repeat_rule.`);
      if (Object.keys(dbUpdates).length === 0) {
        return { data: null, repeatPersisted: false };
      }
      const retry = await supabase!.from(table).update(dbUpdates).eq('id', id).select().single();
      if (retry.error) throw retry.error;
      return { data: retry.data, repeatPersisted: false };
    }
    throw error;
  };

  const addFarmEvent = async (event: Omit<FarmEvent, 'id'>) => {
    if (!supabase) {
      const newId = (farmEvents.length + 1).toString();
      setFarmEvents(prev => [...prev, { ...event, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      date: event.date,
      type: event.type,
      event: event.event,
      tag: event.tag,
      diagnosis: event.diagnosis,
      notes: event.notes ?? '',
      done_by: event.doneBy,
      status: event.status,
      user_id: targetUserId,
    };
    try {
      const { data, repeatPersisted } = await insertWithRepeatFallback('farm_events', dbData, event.repeat);
      if (data) {
        const mapped = mapFarmEventFromDb(data);
        if (!repeatPersisted && event.repeat) mapped.repeat = event.repeat;
        setFarmEvents(prev => [...prev, mapped]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addFarmEvent, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setFarmEvents(prev => [...prev, { ...event, id: fallbackId }]);
    }
  };

  const addTodoTask = async (todo: Omit<TodoTask, 'id'>) => {
    if (!supabase) {
      const newId = (todoList.length + 1).toString();
      setTodoList(prev => [...prev, { ...todo, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      date: todo.date,
      description: todo.description,
      status: todo.status,
      created_by: todo.createdBy,
      last_edited: todo.lastEdited,
      priority: todo.priority,
      user_id: targetUserId,
    };
    try {
      const { data, repeatPersisted } = await insertWithRepeatFallback('todo_tasks', dbData, todo.repeat);
      if (data) {
        const mapped = mapTodoFromDb(data);
        if (!repeatPersisted && todo.repeat) mapped.repeat = todo.repeat;
        setTodoList(prev => [...prev, mapped]);
      }
    } catch (err) {
      console.warn("[FarmDataContext] Network error in addTodoTask, saving locally:", err);
      setIsOffline(true);
      const fallbackId = `offline_${Date.now()}`;
      setTodoList(prev => [...prev, { ...todo, id: fallbackId }]);
    }
  };

  const addObservation = async (obs: Omit<Observation, 'id'>) => {
    if (!supabase) {
      const newId = (observations.length + 1).toString();
      setObservations(prev => [...prev, { ...obs, id: newId }]);
      return;
    }
    if (!targetUserId) throw new Error("No active farmer selected");
    const dbData = {
      date: obs.date,
      tag: obs.tag,
      category: obs.category,
      sub_category: obs.subCategory,
      points: obs.points || 0,
      verification_status: obs.verificationStatus || 'verified',
      observation: obs.observation,
      severity: obs.severity,
      observer: obs.observer,
      status: obs.status || 'unresolved',
      user_id: targetUserId,
    };
    try {
      const { data, repeatPersisted } = await insertWithRepeatFallback('observations', dbData, obs.repeat);
      if (data) {
        const mapped = mapObservationFromDb(data);
        if (!repeatPersisted && obs.repeat) mapped.repeat = obs.repeat;
        setObservations(prev => [...prev, mapped]);
      }
    } catch (e: any) {
      console.warn("DB Insert Failed. If column doesn't exist, you must run the SQL migration script:", e.message);
      // Fallback: Just insert locally if it failed due to schema mismatch
      const newId = (observations.length + 1).toString();
      setObservations(prev => [...prev, { ...obs, id: newId }]);
      throw e;
    }
  };

  const verifyObservation = async (id: string, status: 'pending' | 'verified' | 'rejected') => {
    try {
      if (!supabase) {
        setObservations(prev => prev.map(o => o.id === id ? { ...o, verificationStatus: status } : o));
        return;
      }
      const { error } = await supabase
        .from('observations')
        .update({ verification_status: status })
        .eq('id', id);
      if (error) throw error;
      setObservations(prev => prev.map(o => o.id === id ? { ...o, verificationStatus: status } : o));
    } catch (e: any) {
      alert("Failed to verify observation: " + e.message);
    }
  };

  const toggleTodoStatus = async (id: string, currentStatus: 'pending' | 'completed' | 'overdue') => {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    if (!supabase) {
      setTodoList(prev => prev.map(t => t.id === id ? { ...t, status: newStatus } : t));
      return;
    }
    const { error } = await supabase
      .from('todo_tasks')
      .update({ status: newStatus, last_edited: new Date().toISOString().split('T')[0] })
      .eq('id', id);

    if (error) throw error;
    setTodoList(prev => prev.map(t => t.id === id ? { ...t, status: newStatus, lastEdited: new Date().toISOString().split('T')[0] } : t));
  };

  const updateFarmEvent = async (id: string, updates: Partial<FarmEvent>) => {
    if (!supabase) {
      setFarmEvents(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
      return;
    }
    const dbUpdates: any = {};
    if (updates.date !== undefined) dbUpdates.date = updates.date;
    if (updates.type !== undefined) dbUpdates.type = updates.type;
    if (updates.event !== undefined) dbUpdates.event = updates.event;
    if (updates.tag !== undefined) dbUpdates.tag = updates.tag;
    if (updates.diagnosis !== undefined) dbUpdates.diagnosis = updates.diagnosis;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes ?? '';
    if (updates.doneBy !== undefined) dbUpdates.done_by = updates.doneBy;
    if (updates.status !== undefined) dbUpdates.status = updates.status;

    const { data, repeatPersisted } = await updateWithRepeatFallback('farm_events', id, dbUpdates, updates.repeat);
    if (data) {
      const mapped = mapFarmEventFromDb(data);
      if (!repeatPersisted && updates.repeat !== undefined) mapped.repeat = updates.repeat;
      setFarmEvents(prev => prev.map(e => e.id === id ? mapped : e));
    } else if (!repeatPersisted && updates.repeat !== undefined) {
      setFarmEvents(prev => prev.map(e => e.id === id ? { ...e, repeat: updates.repeat } : e));
    }
  };

  const updateObservation = async (id: string, updates: Partial<Observation>) => {
    if (!supabase) {
      setObservations(prev => prev.map(o => o.id === id ? { ...o, ...updates } : o));
      return;
    }
    const dbUpdates: any = {};
    if (updates.date !== undefined) dbUpdates.date = updates.date;
    if (updates.tag !== undefined) dbUpdates.tag = updates.tag;
    if (updates.severity !== undefined) dbUpdates.severity = updates.severity;
    if (updates.observer !== undefined) dbUpdates.observer = updates.observer;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    
    if (updates.category !== undefined) dbUpdates.category = updates.category;
    if (updates.subCategory !== undefined) dbUpdates.sub_category = updates.subCategory;
    if (updates.points !== undefined) dbUpdates.points = updates.points;
    if (updates.verificationStatus !== undefined) dbUpdates.verification_status = updates.verificationStatus;

    if (updates.observation !== undefined) {
      dbUpdates.observation = updates.observation;
    }

    const { data, repeatPersisted } = await updateWithRepeatFallback('observations', id, dbUpdates, updates.repeat);
    if (data) {
      const mapped = mapObservationFromDb(data);
      if (!repeatPersisted && updates.repeat !== undefined) mapped.repeat = updates.repeat;
      setObservations(prev => prev.map(o => o.id === id ? mapped : o));
    } else if (!repeatPersisted && updates.repeat !== undefined) {
      setObservations(prev => prev.map(o => o.id === id ? { ...o, repeat: updates.repeat } : o));
    }
  };

  const updateTodoTask = async (id: string, updates: Partial<TodoTask>) => {
    if (!supabase) {
      setTodoList(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
      return;
    }
    const dbUpdates: any = {};
    if (updates.date !== undefined) dbUpdates.date = updates.date;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.createdBy !== undefined) dbUpdates.created_by = updates.createdBy;
    if (updates.lastEdited !== undefined) dbUpdates.last_edited = updates.lastEdited;
    if (updates.priority !== undefined) dbUpdates.priority = updates.priority;

    const { data, repeatPersisted } = await updateWithRepeatFallback('todo_tasks', id, dbUpdates, updates.repeat);
    if (data) {
      const mapped = mapTodoFromDb(data);
      if (!repeatPersisted && updates.repeat !== undefined) mapped.repeat = updates.repeat;
      setTodoList(prev => prev.map(t => t.id === id ? mapped : t));
    } else if (!repeatPersisted && updates.repeat !== undefined) {
      setTodoList(prev => prev.map(t => t.id === id ? { ...t, repeat: updates.repeat } : t));
    }
  };

  const saveAnimalWeight = async (record: Omit<AnimalWeight, 'id'>) => {
    if (!record.animalTag) {
      console.warn("saveAnimalWeight: animalTag is missing");
      return;
    }
    const existing = animalWeights.find(w => 
      w.animalTag.toLowerCase() === record.animalTag.toLowerCase() && 
      Number(w.year) === Number(record.year)
    );

    const formatMonthStr = (newVal: any, existingVal: any): string | undefined => {
      if (newVal !== undefined && newVal !== null && String(newVal).trim() !== '') {
        return String(newVal).trim();
      }
      if (existingVal !== undefined && existingVal !== null && String(existingVal).trim() !== '') {
        return String(existingVal).trim();
      }
      return undefined;
    };

    const parseMonthNum = (newVal: any, existingVal: any): number | null => {
      if (newVal !== undefined && newVal !== null && String(newVal).trim() !== '') {
        const n = Number(newVal);
        return isNaN(n) ? null : n;
      }
      if (existingVal !== undefined && existingVal !== null && String(existingVal).trim() !== '') {
        const n = Number(existingVal);
        return isNaN(n) ? null : n;
      }
      return null;
    };

    if (!supabase) {
      setAnimalWeights(prev => {
        const index = prev.findIndex(w => w.animalTag.toLowerCase() === record.animalTag.toLowerCase() && Number(w.year) === Number(record.year));
        const mergedRecord: AnimalWeight = {
          id: existing?.id || (prev.length + 1).toString(),
          animalTag: record.animalTag,
          year: Number(record.year),
          jan: formatMonthStr(record.jan, existing?.jan),
          feb: formatMonthStr(record.feb, existing?.feb),
          mar: formatMonthStr(record.mar, existing?.mar),
          apr: formatMonthStr(record.apr, existing?.apr),
          may: formatMonthStr(record.may, existing?.may),
          jun: formatMonthStr(record.jun, existing?.jun),
          jul: formatMonthStr(record.jul, existing?.jul),
          aug: formatMonthStr(record.aug, existing?.aug),
          sep: formatMonthStr(record.sep, existing?.sep),
          oct: formatMonthStr(record.oct, existing?.oct),
          nov: formatMonthStr(record.nov, existing?.nov),
          dec: formatMonthStr(record.dec, existing?.dec),
        };
        if (index >= 0) {
          const copy = [...prev];
          copy[index] = mergedRecord;
          return copy;
        }
        return [...prev, mergedRecord];
      });
      return;
    }
    const dbData = {
      user_id: targetUserId,
      animal_tag: record.animalTag,
      year: Number(record.year),
      jan: parseMonthNum(record.jan, existing?.jan),
      feb: parseMonthNum(record.feb, existing?.feb),
      mar: parseMonthNum(record.mar, existing?.mar),
      apr: parseMonthNum(record.apr, existing?.apr),
      may: parseMonthNum(record.may, existing?.may),
      jun: parseMonthNum(record.jun, existing?.jun),
      jul: parseMonthNum(record.jul, existing?.jul),
      aug: parseMonthNum(record.aug, existing?.aug),
      sep: parseMonthNum(record.sep, existing?.sep),
      oct: parseMonthNum(record.oct, existing?.oct),
      nov: parseMonthNum(record.nov, existing?.nov),
      dec: parseMonthNum(record.dec, existing?.dec),
      production_year: selectedProductionYear,
    };

    const { data, error } = await supabase
      .from('animal_weights')
      .upsert(dbData, { onConflict: 'user_id,animal_tag,year' })
      .select()
      .single();

    if (error) throw error;
    if (data) {
      const mapped = mapWeightFromDb(data);
      setAnimalWeights(prev => {
        const index = prev.findIndex(w => w.animalTag.toLowerCase() === record.animalTag.toLowerCase() && Number(w.year) === Number(record.year));
        if (index >= 0) {
          const copy = [...prev];
          copy[index] = mapped;
          return copy;
        }
        return [...prev, mapped];
      });
    }
  };

  const updateFarmInspection = async (updatesOrField: Partial<FarmInspection> | keyof FarmInspection, value?: any) => {
    let updates: Partial<FarmInspection> = {};
    if (typeof updatesOrField === 'string') {
      updates = { [updatesOrField]: value };
    } else {
      updates = updatesOrField;
    }

    let updated = { ...farmInspection, ...updates };

    // 1. Recalculate biosecurityRating if any related parameters change
    if (
      'quarantineIntakeIsolation' in updates ||
      'herdTrackingMovementLogs' in updates ||
      'farmBoundaryPestControl' in updates ||
      'sanitationVisitorControl' in updates
    ) {
      updated.biosecurityRating = Number(
        ((updated.quarantineIntakeIsolation + updated.herdTrackingMovementLogs + updated.farmBoundaryPestControl + updated.sanitationVisitorControl) / 4).toFixed(2)
      );
    }

    // 2. Recalculate dewormingPractice if any related parameters change
    if (
      'dewormingTiming' in updates ||
      'dewormingRotation' in updates ||
      'dewormingPrecision' in updates ||
      'dewormingTargeted' in updates
    ) {
      updated.dewormingPractice = Number(
        ((updated.dewormingTiming + updated.dewormingRotation + updated.dewormingPrecision + updated.dewormingTargeted) / 4).toFixed(2)
      );
    }

    // 3. Recalculate prudentAnthelmintic if any related parameters change
    if (
      'anthelminticClassSelection' in updates ||
      'anthelminticAdminRoute' in updates ||
      'anthelminticEquipmentCalib' in updates ||
      'anthelminticWithholdingComp' in updates
    ) {
      updated.prudentAnthelmintic = Number(
        ((updated.anthelminticClassSelection + updated.anthelminticAdminRoute + updated.anthelminticEquipmentCalib + updated.anthelminticWithholdingComp) / 4).toFixed(2)
      );
    }

    // 4. Recalculate prudentAntibiotics if any related parameters change
    if (
      'antibioticPrescriptionControl' in updates ||
      'antibioticDrugClassification' in updates ||
      'antibioticTreatmentRecords' in updates ||
      'antibioticCourseCompletion' in updates
    ) {
      updated.prudentAntibiotics = Number(
        ((updated.antibioticPrescriptionControl + updated.antibioticDrugClassification + updated.antibioticTreatmentRecords + updated.antibioticCourseCompletion) / 4).toFixed(2)
      );
    }

    // 5. Recalculate cpdStaffControl if any related parameters change
    if (
      'cpdTrainingFrequency' in updates ||
      'cpdProtocolAwareness' in updates ||
      'cpdVetCollaboration' in updates ||
      'cpdBenchmarkTracking' in updates
    ) {
      updated.cpdStaffControl = Number(
        ((updated.cpdTrainingFrequency + updated.cpdProtocolAwareness + updated.cpdVetCollaboration + updated.cpdBenchmarkTracking) / 4).toFixed(2)
      );
    }

    // 6. Recalculate vaccinationCoverage if any related parameters change
    if (
      'vaccProtocolAdherence' in updates ||
      'vaccHerdPenetration' in updates ||
      'vaccTimingAccuracy' in updates ||
      'vaccColdChainIntegrity' in updates
    ) {
      updated.vaccinationCoverage = Number(
        ((updated.vaccProtocolAdherence + updated.vaccHerdPenetration + updated.vaccTimingAccuracy + updated.vaccColdChainIntegrity) / 4).toFixed(2)
      );
    }

    // 7. Recalculate drugBoxManagement if any related parameters change
    if (
      'dbExpiryInventory' in updates ||
      'dbStorageCleanliness' in updates ||
      'dbSecurityAccess' in updates ||
      'dbDisposalPractices' in updates
    ) {
      updated.drugBoxManagement = Number(
        ((updated.dbExpiryInventory + updated.dbStorageCleanliness + updated.dbSecurityAccess + updated.dbDisposalPractices) / 4).toFixed(2)
      );
    }

    // 8. Recalculate nutritionalDeficiencies if any related parameters change
    if (
      'dungConsistency' in updates ||
      'rumenFill' in updates ||
      'coatSkin' in updates ||
      'motilityLocomotion' in updates
    ) {
      updated.nutritionalDeficiencies = Number(
        ((updated.dungConsistency + updated.rumenFill + updated.coatSkin + updated.motilityLocomotion) / 4).toFixed(2)
      );
    }

    // 9. Recalculate growthRatePerception if any related parameters change
    if (
      'muscleDefinition' in updates ||
      'frameSizing' in updates ||
      'fatCoverDevelopment' in updates ||
      'skeletalSymmetry' in updates
    ) {
      updated.growthRatePerception = Number(
        ((updated.muscleDefinition + updated.frameSizing + updated.fatCoverDevelopment + updated.skeletalSymmetry) / 4).toFixed(2)
      );
    }

    // 10. Recalculate overallNutritionalHealth if any related parameters change
    if (
      'bunkFeedAvailability' in updates ||
      'rationSortingBehaviour' in updates ||
      'waterQualityAccess' in updates ||
      'forageQualityPerception' in updates
    ) {
      updated.overallNutritionalHealth = Number(
        ((updated.bunkFeedAvailability + updated.rationSortingBehaviour + updated.waterQualityAccess + updated.forageQualityPerception) / 4).toFixed(2)
      );
    }

    const nowStr = new Date().toISOString();
    const updatedWithTime = { ...updated, updatedAt: nowStr };
    setFarmInspection(updatedWithTime);

    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      if (!targetUserId) throw new Error("No target user ID — admin may have no selectedFarmer");
      console.log('[updateFarmInspection] Saving to user_id:', targetUserId);
      console.log('[updateFarmInspection] recordsOverrides:', JSON.stringify(updated.recordsOverrides));
      
      const { updatedAt: _, ...dbData } = updated;
      const { data: saveResult, error } = await supabase
        .from('farm_inspections')
        .update({ data: dbData, updated_at: nowStr })
        .eq('user_id', targetUserId)
        .select('id, user_id, updated_at');
      if (error) {
        console.error('[updateFarmInspection] Supabase error:', error);
        throw error;
      }
      console.log('[updateFarmInspection] Save success:', JSON.stringify(saveResult));
    } catch (error) {
      console.error('Error updating farm inspection in Supabase:', error);
    }
  };

  const updateAnimal = async (tag: string, updates: Partial<Animal>) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      
      const dbUpdates: any = {};
      if (updates.tag !== undefined) dbUpdates.tag = updates.tag;
      if (updates.age !== undefined) dbUpdates.age = updates.age;
      if (updates.dateOfBirth !== undefined) dbUpdates.date_of_birth = updates.dateOfBirth || null;
      if (updates.breed !== undefined) dbUpdates.breed = updates.breed;
      if (updates.sex !== undefined) dbUpdates.sex = updates.sex;
      if (updates.stockType !== undefined) dbUpdates.stock_type = updates.stockType;
      if (updates.source !== undefined) dbUpdates.source = updates.source;
      if (updates.weight !== undefined) dbUpdates.weight = updates.weight;
      if (updates.previousWeight !== undefined) dbUpdates.previous_weight = updates.previousWeight;
      if (updates.daysBetweenWeights !== undefined) dbUpdates.days_between_weights = updates.daysBetweenWeights;
      if (updates.bcs !== undefined) dbUpdates.bcs = updates.bcs;
      if (updates.isBreedingCow !== undefined) dbUpdates.is_breeding_cow = updates.isBreedingCow;
      if (updates.observer !== undefined) dbUpdates.observer = updates.observer;
      if (updates.birthWeight !== undefined) dbUpdates.birth_weight = updates.birthWeight;
      if (updates.deliveryType !== undefined) dbUpdates.delivery_type = updates.deliveryType;
      if (updates.sire !== undefined) dbUpdates.sire = updates.sire;
      if (updates.dam !== undefined) dbUpdates.dam = updates.dam;
      if (updates.dateOfWeaning !== undefined) dbUpdates.date_of_weaning = updates.dateOfWeaning || null;
      if (updates.weaningWeight !== undefined) dbUpdates.weaning_weight = updates.weaningWeight != null ? Number(updates.weaningWeight) : null;
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.weight30day !== undefined) dbUpdates.weight_30day = updates.weight30day != null ? Number(updates.weight30day) : null;
      if (updates.weight100day !== undefined) dbUpdates.weight_100day = updates.weight100day != null ? Number(updates.weight100day) : null;
      if (updates.weight1weekPostWeaning !== undefined) dbUpdates.weight_1week_post_weaning = updates.weight1weekPostWeaning != null ? Number(updates.weight1weekPostWeaning) : null;
      if (updates.weight6monthsPostWeaning !== undefined) dbUpdates.weight_6months_post_weaning = updates.weight6monthsPostWeaning != null ? Number(updates.weight6monthsPostWeaning) : null;
      if (updates.calfStatus !== undefined) dbUpdates.calf_status = updates.calfStatus || null;
      if (updates.preWeaningMortality !== undefined) dbUpdates.pre_weaning_mortality = updates.preWeaningMortality ?? false;

      if (!targetUserId) throw new Error("No active farmer selected");
      const { data, error } = await supabase
        .from('animals')
        .update(dbUpdates)
        .eq('tag', tag)
        .eq('user_id', targetUserId)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        if (updates.preWeaningMortality === true) {
          const exists = mortalityRecords.find(m => m.animalId === tag);
          if (!exists) {
            const mortPayload = {
              user_id: targetUserId,
              animal_tag: tag,
              date: new Date().toISOString().split('T')[0],
              cause: 'Pre-weaning Mortality',
              is_pre_weaning: true,
              production_year: selectedProductionYear
            };
            const { data: mortData, error: mortErr } = await supabase.from('mortality_records').insert(mortPayload).select().single();
            if (!mortErr && mortData) {
              setMortalityRecords(prev => [mapMortalityFromDb(mortData), ...prev]);
            }
          }
          setAnimals(prev => prev.filter(a => a.tag.toLowerCase() !== tag.toLowerCase()));
        } else {
          setAnimals(prev => prev.map(a => a.tag.toLowerCase() === tag.toLowerCase() ? mapAnimalFromDb(data) : a));
        }
      }
    } catch (error) {
      console.error('Error updating animal in Supabase:', error);
      // Fallback
      if (updates.preWeaningMortality === true) {
        setAnimals(prev => prev.filter(a => a.tag.toLowerCase() !== tag.toLowerCase()));
      } else {
        setAnimals(prev => prev.map(a => a.tag.toLowerCase() === tag.toLowerCase() ? { ...a, ...updates } : a));
      }
    }
  };

  const updateAnimalWeight = async (tag: string, weight: number, previousWeight?: number, daysBetweenWeights?: number) => {
    try {
      if (!supabase) throw new Error("Supabase client is not initialized");
      const animal = animals.find(a => a.tag.toLowerCase() === tag.toLowerCase());
      if (!animal) return;

      const updatedFields = {
        weight,
        previous_weight: previousWeight !== undefined ? previousWeight : animal.previousWeight,
        days_between_weights: daysBetweenWeights !== undefined ? daysBetweenWeights : 30,
      };

      if (!targetUserId) throw new Error("No active farmer selected");
      const { data, error } = await supabase
        .from('animals')
        .update(updatedFields)
        .eq('tag', animal.tag)
        .eq('user_id', targetUserId)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setAnimals(prev => prev.map(a => a.tag.toLowerCase() === tag.toLowerCase() ? mapAnimalFromDb(data) : a));
      }
    } catch (error) {
      console.error('Error updating animal weight:', error);
      // Fallback
      setAnimals(prevAnimals => prevAnimals.map(a => {
        if (a.tag.toLowerCase() === tag.toLowerCase()) {
          return {
            ...a,
            weight,
            previousWeight: previousWeight !== undefined ? previousWeight : a.previousWeight,
            daysBetweenWeights: daysBetweenWeights !== undefined ? daysBetweenWeights : 30,
          };
        }
        return a;
      }));
    }
  };


  // --- FORMULAS & CALCULATIONS ---

  // A. NUTRITION CALCULATIONS
  
  // 1. Average Daily Gain (ADG)
  const calculateADG = (aliveAnimals: Animal[], animalWeights: AnimalWeight[]) => {
    const totals = { goats: 0, cattle: 0, sheep: 0, pigs: 0, chickens: 0 };
    const counts = { goats: 0, cattle: 0, sheep: 0, pigs: 0, chickens: 0 };
    const months: (keyof AnimalWeight)[] = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

    const isValidWeight = (val: any, max = 1500): boolean => {
      if (val === null || val === undefined || val === '') return false;
      const n = Number(val);
      return !isNaN(n) && n > 0 && n <= max;
    };

    aliveAnimals.forEach(animal => {
      const row = animalWeights.find(w => w.animalTag === animal.tag);
      let currentWeight: number | null = null;
      let lastWeight: number | null = null;

      if (row) {
        const recorded: number[] = [];
        months.forEach(m => {
          const val = row[m];
          if (isValidWeight(val, 1500)) {
            recorded.push(Number(val));
          }
        });
        if (recorded.length >= 2) {
          currentWeight = recorded[recorded.length - 1];
          lastWeight = recorded[recorded.length - 2];
        } else if (recorded.length === 1) {
          currentWeight = recorded[0];
          if (isValidWeight(animal.previousWeight, 1500)) {
            lastWeight = Number(animal.previousWeight);
          } else if (isValidWeight(animal.birthWeight, 120)) {
            lastWeight = Number(animal.birthWeight);
          }
        }
      }

      if (currentWeight === null || lastWeight === null) {
        if (isValidWeight(animal.weight, 1500) && isValidWeight(animal.previousWeight, 1500)) {
          currentWeight = Number(animal.weight);
          lastWeight = Number(animal.previousWeight);
        } else if (isValidWeight(animal.weaningWeight, 600) && isValidWeight(animal.birthWeight, 120)) {
          currentWeight = Number(animal.weaningWeight);
          lastWeight = Number(animal.birthWeight);
        }
      }

      if (currentWeight !== null && lastWeight !== null) {
        let ageInDays = 0;
        if (animal.dateOfBirth) {
          const dob = new Date(animal.dateOfBirth);
          ageInDays = Math.round((new Date().getTime() - dob.getTime()) / (1000 * 3600 * 24));
        } else if (animal.age) {
          const y = animal.age.match(/(\d+)\s*y/);
          const m = animal.age.match(/(\d+)\s*m/);
          const d = animal.age.match(/(\d+)\s*d/);
          ageInDays = (y ? parseInt(y[1]) * 365 : 0) + (m ? parseInt(m[1]) * 30.4 : 0) + (d ? parseInt(d[1]) : 0);
        }

        if (ageInDays > 0) {
          const adg = (currentWeight - lastWeight) / ageInDays;
          // Biological livestock outlier filter: daily gain must be realistically between -5.0 and +5.0 kg/day
          if (adg >= -5 && adg <= 5) {
            const sType = animal.stockType;
            if (sType === 'Goat') {
              totals.goats += adg; counts.goats++;
            } else if (['Cow', 'Bull', 'Steer', 'Heifer', 'Bullying Heifer', 'Calve', 'Calf'].includes(sType)) {
              totals.cattle += adg; counts.cattle++;
            } else if (sType === 'Sheep') {
              totals.sheep += adg; counts.sheep++;
            } else if (sType === 'Pig') {
              totals.pigs += adg; counts.pigs++;
            } else if (sType === 'Chicken') {
              totals.chickens += adg; counts.chickens++;
            }
          }
        }
      }
    });

    return {
      goats: counts.goats > 0 ? Number((totals.goats / counts.goats).toFixed(3)) : 0,
      cattle: counts.cattle > 0 ? Number((totals.cattle / counts.cattle).toFixed(3)) : 0,
      sheep: counts.sheep > 0 ? Number((totals.sheep / counts.sheep).toFixed(3)) : 0,
      pigs: counts.pigs > 0 ? Number((totals.pigs / counts.pigs).toFixed(3)) : 0,
      chickens: counts.chickens > 0 ? Number((totals.chickens / counts.chickens).toFixed(3)) : 0,
    };
  };

  // 2. Feed Conversion Ratio (FCR)
  const calculateFCR = () => {
    // Basic calculation if we don't have detailed feed intake per animal
    const fcrTotals = { cattle: 0, chicken: 0, dairy: 0, pigs: 0 };
    const fcrCounts = { cattle: 0, chicken: 0, dairy: 0, pigs: 0 };

    return {
      cattle: fcrCounts.cattle > 0 ? fcrTotals.cattle / fcrCounts.cattle : 0,
      chicken: fcrCounts.chicken > 0 ? fcrTotals.chicken / fcrCounts.chicken : 0,
      dairy: fcrCounts.dairy > 0 ? fcrTotals.dairy / fcrCounts.dairy : 0,
      pigs: fcrCounts.pigs > 0 ? fcrTotals.pigs / fcrCounts.pigs : 0,
    };
  };

  // 3. Body Condition Score (BCS)
  const calculateBCS = (aliveAnimals: Animal[]) => {
    const cows = aliveAnimals.filter(a => a.stockType === 'Cow' || a.stockType === 'Heifer');
    
    let totalHerdBcs = 0;
    let herdCount = 0;
    aliveAnimals.forEach(a => {
      if (a.bcs !== undefined && a.bcs !== null) {
        totalHerdBcs += a.bcs;
        herdCount++;
      }
    });

    let totalCowsBcs = 0;
    let cowsCount = 0;
    cows.forEach(a => {
      if (a.bcs !== undefined && a.bcs !== null) {
        totalCowsBcs += a.bcs;
        cowsCount++;
      }
    });

    return {
      averageHerdBCS: herdCount > 0 ? Number((totalHerdBcs / herdCount).toFixed(2)) : 0,
      averageBreedingBCS: cowsCount > 0 ? Number((totalCowsBcs / cowsCount).toFixed(2)) : 0,
    };
  };

  // B. REPRODUCTION & GENETICS CALCULATIONS
  const calculateReproductionMetrics = (aliveAnimals: Animal[]) => {
    const eligibleCows = aliveAnimals.filter(a => a.stockType === 'Cow' || (a.stockType === 'Heifer' && a.isBreedingCow));
    
    const pregnantBreedings = breedingRecords.filter(r => r.breedingStatus === 'Confirmed Pregnant');
    const conceptionRate = breedingRecords.length > 0 ? (pregnantBreedings.length / breedingRecords.length) * 100 : 0;
    
    const calvesBorn = aliveAnimals.filter(a => ['Calve', 'Calf'].includes(a.stockType)).length;
    const calvingPercentage = eligibleCows.length > 0 ? (calvesBorn / eligibleCows.length) * 100 : 0;

    const heatDetectionRate = 0;
    const submissionRate = 0;
    const avgBirthingToServiceInterval = 0;
    const pregnancyRate28d = 0;
    const pregnancyRate42d = 0;
    const pregnancyRate200d = 0;
    const pregnancyRateCycle = 0;
    const calvingRate21d = 0;
    const barrenCowRate = 0;

    return {
      avgBirthingToServiceInterval,
      heatDetectionRate,
      submissionRate,
      conceptionRate,
      pregnancyRate28d,
      pregnancyRate42d,
      pregnancyRate200d,
      pregnancyRateCycle,
      calvingRate21d,
      barrenCowRate,
      calvingPercentage,
    };
  };

  // C. PRODUCTION CALCULATIONS
  const YOUNG_STOCK_TYPES = ['Calve', 'Calf', 'Kid', 'Lamb', 'Piglet'];

  const getAnimalAgeInMonths = (animal: any): number | null => {
    if (!animal) return null;
    const dobStr = animal.date_of_birth || animal.dateOfBirth;
    if (dobStr) {
      const dob = new Date(dobStr);
      if (!isNaN(dob.getTime())) {
        const now = new Date();
        let months = (now.getFullYear() - dob.getFullYear()) * 12 + (now.getMonth() - dob.getMonth());
        if (now.getDate() < dob.getDate()) months -= 1;
        return Math.max(0, months);
      }
    }

    const ageStr = animal.age || (typeof animal === 'string' ? animal : '');
    if (ageStr) {
      let totalMonths = 0;
      let matched = false;
      const yMatch = ageStr.match(/(\d+)\s*y/i);
      const mMatch = ageStr.match(/(\d+)\s*m/i);
      const dMatch = ageStr.match(/(\d+)\s*d/i);
      if (yMatch) {
        totalMonths += parseInt(yMatch[1], 10) * 12;
        matched = true;
      }
      if (mMatch) {
        totalMonths += parseInt(mMatch[1], 10);
        matched = true;
      }
      if (dMatch && !yMatch && !mMatch) {
        totalMonths += parseInt(dMatch[1], 10) / 30.4375;
        matched = true;
      }
      if (matched) return totalMonths;
    }

    return null;
  };

  const determineAnimalStage = (animal: any): 'pre_weaning' | 'post_weaning' | 'adult' => {
    if (!animal) return 'adult';
    const ageMonths = getAnimalAgeInMonths(animal);
    if (ageMonths !== null) {
      if (ageMonths < 6) return 'pre_weaning';
      if (ageMonths < 12) return 'post_weaning';
      return 'adult';
    }

    const stockType = animal.stock_type || animal.stockType || '';
    const isYoungStock = YOUNG_STOCK_TYPES.includes(stockType);
    if (isYoungStock) {
      const isWeaned = Boolean(animal.date_of_weaning || animal.dateOfWeaning) ||
        animal.calf_status === 'Weaned' || animal.calfStatus === 'Weaned' ||
        animal.calf_status === 'Replacement' || animal.calfStatus === 'Replacement' ||
        animal.calf_status === 'Sold' || animal.calfStatus === 'Sold' ||
        Number(animal.weaning_weight || animal.weaningWeight || 0) > 0;
      return isWeaned ? 'post_weaning' : 'pre_weaning';
    }

    return 'adult';
  };

  const isOffspringAnimal = (a: Animal) => {
    return determineAnimalStage(a) === 'pre_weaning';
  };

  const calculateProductionMetrics = (aliveAnimals: Animal[], animalWeights: AnimalWeight[] = []) => {
    const calves = aliveAnimals.filter(isOffspringAnimal);
    const eligibleCows = aliveAnimals.filter(a => a.stockType === 'Cow' || (a.stockType === 'Heifer' && a.isBreedingCow));
    
    const weanedCalves = calves.filter(a => Boolean(a.dateOfWeaning) || a.calfStatus === 'Replacement' || a.calfStatus === 'Sold' || Number(a.weaningWeight || 0) > 0);
    const unweanedCalves = calves.filter(a => !Boolean(a.dateOfWeaning) && a.calfStatus !== 'Replacement' && a.calfStatus !== 'Sold' && !(Number(a.weaningWeight || 0) > 0));
    const weaningPercentage = eligibleCows.length > 0 ? (weanedCalves.length / eligibleCows.length) * 100 : 0;

    const months: (keyof AnimalWeight)[] = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const isValidWeight = (val: any, max = 1500): boolean => {
      if (val === null || val === undefined || val === '') return false;
      const n = Number(val);
      return !isNaN(n) && n > 0 && n <= max;
    };

    const getAnimalADG = (animal: Animal): number | null => {
      const row = animalWeights.find(w => w.animalTag === animal.tag);
      let currentWeight: number | null = null;
      let lastWeight: number | null = null;

      if (row) {
        const recorded: number[] = [];
        months.forEach(m => {
          const val = row[m];
          if (isValidWeight(val, 1500)) {
            recorded.push(Number(val));
          }
        });
        if (recorded.length >= 2) {
          currentWeight = recorded[recorded.length - 1];
          lastWeight = recorded[recorded.length - 2];
        } else if (recorded.length === 1) {
          currentWeight = recorded[0];
          if (isValidWeight(animal.previousWeight, 1500)) {
            lastWeight = Number(animal.previousWeight);
          } else if (isValidWeight(animal.birthWeight, 120)) {
            lastWeight = Number(animal.birthWeight);
          }
        }
      }

      if (currentWeight === null || lastWeight === null) {
        if (isValidWeight(animal.weight, 1500) && isValidWeight(animal.previousWeight, 1500)) {
          currentWeight = Number(animal.weight);
          lastWeight = Number(animal.previousWeight);
        } else if (isValidWeight(animal.weaningWeight, 600) && isValidWeight(animal.birthWeight, 120)) {
          currentWeight = Number(animal.weaningWeight);
          lastWeight = Number(animal.birthWeight);
        }
      }

      if (currentWeight !== null && lastWeight !== null) {
        let ageInDays = 0;
        if (animal.dateOfBirth) {
          const dob = new Date(animal.dateOfBirth);
          ageInDays = Math.round((new Date().getTime() - dob.getTime()) / (1000 * 3600 * 24));
        } else if (animal.age) {
          const y = animal.age.match(/(\d+)\s*y/);
          const m = animal.age.match(/(\d+)\s*m/);
          const d = animal.age.match(/(\d+)\s*d/);
          ageInDays = (y ? parseInt(y[1]) * 365 : 0) + (m ? parseInt(m[1]) * 30.4 : 0) + (d ? parseInt(d[1]) : 0);
        }

        if (ageInDays > 0) {
          const adg = (currentWeight - lastWeight) / ageInDays;
          if (adg >= -5 && adg <= 5) {
            return adg;
          }
        }
      }
      return null;
    };

    // Pre-weaning DLWG: ADG of unweaned calves
    let preWeaningSum = 0; 
    let preWeaningCount = 0;
    unweanedCalves.forEach(a => {
      const val = getAnimalADG(a);
      if (val !== null) {
        preWeaningSum += val;
        preWeaningCount++;
      }
    });
    const preWeaningDLWG = preWeaningCount > 0 ? Number((preWeaningSum / preWeaningCount).toFixed(3)) : 0;

    // Post-weaning DLWG: ADG of weaned calves
    let postWeaningSum = 0; 
    let postWeaningCount = 0;
    weanedCalves.forEach(a => {
      const val = getAnimalADG(a);
      if (val !== null) {
        postWeaningSum += val;
        postWeaningCount++;
      }
    });
    const postWeaningDLWG = postWeaningCount > 0 ? Number((postWeaningSum / postWeaningCount).toFixed(3)) : 0;

    // a. Pre-weaning Mortality: (Calves that died prior to weaning) ÷ (Total calves born) * 100
    const preWeaningMortCount = mortalityRecords.filter(m => m.isPreWeaning || m.cause === 'Pre-weaning Mortality' || m.description?.toLowerCase().includes('pre-weaning')).length;
    const totalCalvesBorn = calves.length + preWeaningMortCount;
    const preWeaningMortality = totalCalvesBorn > 0 ? (preWeaningMortCount / totalCalvesBorn) * 100 : 0;

    // b. Post-weaning Mortality: (Calves that died post weaning) ÷ (Total calves weaned) * 100
    const postWeaningMortCount = mortalityRecords.filter(m => !m.isPreWeaning && (m.cause?.toLowerCase().includes('post-weaning') || m.description?.toLowerCase().includes('post-weaning'))).length;
    const totalCalvesWeaned = weanedCalves.length + postWeaningMortCount;
    const postWeaningMortality = totalCalvesWeaned > 0 ? (postWeaningMortCount / totalCalvesWeaned) * 100 : 0;

    // c. Herd Mortality: number of deaths / (opening stock + number of newborns) x 100
    const totalDeaths = mortalityRecords.length;
    const adultAnimalsInHerd = aliveAnimals.filter(a => determineAnimalStage(a) === 'adult').length;
    const adultDeaths = Math.max(0, totalDeaths - preWeaningMortCount - postWeaningMortCount);
    const openingStock = adultAnimalsInHerd + adultDeaths;
    const totalOpeningStockAndNewborns = openingStock + totalCalvesBorn;
    const herdMortality = totalOpeningStockAndNewborns > 0 ? (totalDeaths / totalOpeningStockAndNewborns) * 100 : 0;

    // d. Weaning Rate: (Total calves weaned) ÷ (Total calves born) * 100
    const weaningRate = totalCalvesBorn > 0 ? (weanedCalves.length / totalCalvesBorn) * 100 : 0;

    return {
      weaningPercentage,
      preWeaningDLWG,
      postWeaningDLWG,
      mortalityRates: {
        preWeaning: Number(preWeaningMortality.toFixed(1)),
        postWeaning: Number(postWeaningMortality.toFixed(1)),
        herd: Number(herdMortality.toFixed(1)),
        chicken: 0,
      },
      weaningRate,
    };
  };

  // D. CATEGORY SCORES
  const calculateCategoryScores = (
    adg: any, 
    fcr: any, 
    bcs: any,
    repro: any,
    prod: any
  ) => {
    if (loadingData) {
      return { scoreNutrition: 0, scoreGenetics: 0, scoreHealth: 0, scoreProduction: 0, scoreRecords: 0, scoreDLShift: 0 };
    }
    // 1. NUTRITION
    let nutritionPts = 0;
    let nutritionCount = 0;

    if (adg.cattle > 0) {
      nutritionPts += Math.min((adg.cattle / 1.13) * 100, 100);
      nutritionCount++;
    }
    if (bcs.averageHerdBCS > 0) {
      nutritionPts += Math.min((bcs.averageHerdBCS / 4.0) * 100, 100);
      nutritionCount++;
    }
    if (farmInspection && farmInspection.nutritionalDeficiencies > 0) {
      nutritionPts += Math.min((farmInspection.nutritionalDeficiencies / 5) * 100, 100);
      nutritionCount++;
    }
    if (farmInspection && farmInspection.growthRatePerception > 0) {
      nutritionPts += Math.min((farmInspection.growthRatePerception / 5) * 100, 100);
      nutritionCount++;
    }
    if (farmInspection && farmInspection.overallNutritionalHealth > 0) {
      nutritionPts += Math.min((farmInspection.overallNutritionalHealth / 5) * 100, 100);
      nutritionCount++;
    }

    const scoreNutrition = nutritionCount > 0 ? Math.round(nutritionPts / nutritionCount) : 0;


    // 2. GENETICS SCORE (0-100)
    let geneticsPts = 0;
    let geneticsCount = 0;
    
    if (farmInspection?.geneticsTargets) {
      const keys = [
        'breedingBCS', 'inCalf', 'conceptionRate', 'firstTrimesterPD', 'secondTrimesterPD',
        'thirdTrimesterPD', 'calvingInterval', 'calfMortality', 'calfCropPercent', 'vigour'
      ];
      for (const k of keys) {
        const item = farmInspection.geneticsTargets[k as keyof typeof farmInspection.geneticsTargets];
        // @ts-ignore
        if (item && item.target > 0) {
          // @ts-ignore
          geneticsPts += Math.min((item.attained / item.target) * 100, 100);
          geneticsCount++;
        }
      }
    }

    const scoreGenetics = geneticsCount > 0 ? Math.round(geneticsPts / geneticsCount) : 0;

    // 3. HEALTH SCORE (0-100)
    let healthPts = 0;
    let healthCount = 0;
    const hasInspection = !!farmInspection && farmInspection.nutritionalDeficiencies > 0;
    if (hasInspection) {
      healthPts += ((farmInspection.vaccinationCoverage || 0) + (farmInspection.biosecurityRating || 0) + (farmInspection.dewormingPractice || 0) + (farmInspection.prudentAnthelmintic || 0) + (farmInspection.prudentAntibiotics || 0) + (farmInspection.drugBoxManagement || 0) + (farmInspection.cpdStaffControl || 0)) / 35 * 100;
      healthCount++;
    }
    const scoreHealth = healthCount > 0 ? Math.round(healthPts / healthCount) : 0;

    // 4. PRODUCTION SCORE (0-100)
    let prodPts = 0;
    let prodCount = 0;
    
    // We should compute this against aliveAnimals to match Dashboard
    if (aliveAnimals.length > 0) {
      const p_weaning = (prod.weaningPercentage / 94) * 100;
      const p_adg = (adg.cattle / 0.9) * 100;
      const p_preWeaningDLWG = ((adg.cattle * 0.85) / 0.7) * 100;
      const p_postWeaningDLWG = (adg.cattle / 0.9) * 100;
      const p_preMort = Math.max(0, 100 - (prod.mortalityRates.preWeaning / 5.0) * 100);
      const p_herdMort = Math.max(0, 100 - (prod.mortalityRates.herd / 5.0) * 100);
      const p_weaningRate = (prod.weaningPercentage / 75) * 100;
      
      const p_scores = [p_weaning, p_adg, p_preWeaningDLWG, p_postWeaningDLWG, p_preMort, p_herdMort, p_weaningRate];
      for (const s of p_scores) {
        prodPts += Math.min(s, 100);
        prodCount++;
      }
    }
    const scoreProduction = prodCount > 0 ? Math.round(prodPts / prodCount) : 0;

    // 5. RECORDS SCORE (0-100)
    let recordsPts = 0;
    let recordsCount = 0;
    const hasAnimals = aliveAnimals.length > 0;
    const overrides = farmInspection?.recordsOverrides || {};
    const getVal = (key: string, defaultAttained: number, defaultTarget: number) => {
      const o = overrides[key] || {};
      let a = parseFloat(o.attained ?? defaultAttained) || 0;
      let t = parseFloat(o.target ?? defaultTarget) || 1;
      return Math.min((a / t) * 100, 100);
    };

    if (hasInspection) {
      const accuracy = getVal('data accuracy', (farmInspection.recordsSatisfaction || 0) * 20, 95);
      const knowledge = getVal('knowledge', (farmInspection.recordsTrainingEvidence || 0) * 20, 85);
      const decision = getVal('use in decision making', (farmInspection.recordAccessibilityUsage || 0) * 20, 90);
      recordsPts += (accuracy + knowledge + decision) / 3;
      recordsCount++;
      const birth = getVal('birth registration', farmInspection.maintainsBirth ? 100 : 0, 100);
      const movement = getVal('movement records', farmInspection.maintainsMovements ? 100 : 0, 95);
      const health = getVal('health treatments', farmInspection.maintainsHealth ? 100 : 0, 100);
      const mortality = getVal('mortality records', farmInspection.maintainsMortalities ? 100 : 0, 100);
      const feed = getVal('feed records', farmInspection.maintainsFeed ? 100 : 0, 90);
      recordsPts += (birth + movement + health + mortality + feed) / 5;
      recordsCount++;
    }
    if (hasAnimals) {
      const earTags = getVal('ear tags', 100, 100);
      const eid = getVal('electronic id', 85, 90);
      const brand = getVal('brand registration', 92, 95);
      const dna = getVal('dna profiles', 65, 70);
      recordsPts += (earTags + eid + brand + dna) / 4;
      recordsCount++;
    }
    const scoreRecords = recordsCount > 0 ? Math.round(recordsPts / recordsCount) : 0;

    // 6. OVERALL DLSHIFT SCORE
    let activeCategories = 0;
    let sumScores = 0;
    if (scoreNutrition > 0) { activeCategories++; sumScores += scoreNutrition; }
    if (scoreGenetics > 0) { activeCategories++; sumScores += scoreGenetics; }
    if (scoreHealth > 0) { activeCategories++; sumScores += scoreHealth; }
    if (scoreProduction > 0) { activeCategories++; sumScores += scoreProduction; }
    if (scoreRecords > 0) { activeCategories++; sumScores += scoreRecords; }
    
    const scoreDLShift = activeCategories > 0 ? Math.round(sumScores / activeCategories) : 0;

    return { scoreNutrition, scoreGenetics, scoreHealth, scoreProduction, scoreRecords, scoreDLShift };
  };

  // Run Calculations
  const deadTags = new Set((mortalityRecords || []).map(m => m.animalId).filter(Boolean));
  const aliveAnimals = (animals || []).filter(a => !deadTags.has(a.tag));

  const adg = calculateADG(aliveAnimals, animalWeights);
  const fcr = calculateFCR();
  const bcs = calculateBCS(aliveAnimals);
  const repro = calculateReproductionMetrics(aliveAnimals);
  const prod = calculateProductionMetrics(aliveAnimals, animalWeights);
  
  const scores = calculateCategoryScores(adg, fcr, bcs, repro, prod);

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!profile) return;
    const newProfile = { ...profile, ...updates };

    if (updates.owner_first_name !== undefined || updates.owner_last_name !== undefined) {
      const first = updates.owner_first_name !== undefined ? updates.owner_first_name : (profile.owner_first_name || '');
      const last = updates.owner_last_name !== undefined ? updates.owner_last_name : (profile.owner_last_name || '');
      newProfile.full_name = `${first} ${last}`.trim() || undefined;
    }

    setProfile(newProfile);
    
    try {
      const extraData = {
        owner_first_name: newProfile.owner_first_name,
        owner_last_name: newProfile.owner_last_name,
        address: newProfile.address,
        location: newProfile.location,
        province: newProfile.province,
        phone_number: newProfile.phone_number,
        email: newProfile.email,
      };
      await AsyncStorage.setItem(`profile_extra_${profile.id}`, JSON.stringify(extraData));
    } catch (e) {
      console.error("Error saving profile extras to AsyncStorage:", e);
    }

    if (supabase) {
      const dbUpdates: any = {};
      if (newProfile.full_name !== undefined) dbUpdates.full_name = newProfile.full_name;
      if (newProfile.farm_name !== undefined) dbUpdates.farm_name = newProfile.farm_name;
      
      if (Object.keys(dbUpdates).length > 0) {
        try {
          const { error } = await supabase
            .from('profiles')
            .update(dbUpdates)
            .eq('id', profile.id);
          if (error) throw error;
        } catch (e) {
          console.error("Error updating profile in Supabase:", e);
        }
      }
    }
  };

  return (
    <FarmDataContext.Provider
      value={{
        animals,
        healthRecords,
        breedingRecords,
        pregnancyRecords,
        feedRecords,
        productionRecords,
        mortalityRecords,
        transactions,
        farmInspection,
        bullBreedingRecords,
        animalWeights,
        drugs,
        feedInventory,
        addAnimal,
        deleteAnimal,
        addHealthRecord,
        addBreedingRecord,
        addPregnancyRecord,
        addFeedRecord,
        addProductionRecord,
        addMortalityRecord,
        addTransaction,
        updateFarmInspection,
        updateAnimal,
        updateAnimalWeight,
        addBullBreedingRecord,
        updateBullBreedingRecord,
        deleteBullBreedingRecord,
        saveAnimalWeight,
        addDrug,
        updateDrug,
        deleteDrug,
        addFeedInventoryItem,
        updateFeedInventoryItem,
        deleteFeedInventoryItem,
        updateHealthRecord,
        updateBreedingRecord,
        updatePregnancyRecord,
        updateMortalityRecord,
        deleteMortalityRecord,
        updateTransaction,
        deleteTransaction,
        farmEvents,
        todoList,
        observations,
        addFarmEvent,
        addTodoTask,
        addObservation,
        toggleTodoStatus,
        updateFarmEvent,
        updateObservation,
        verifyObservation,
        updateTodoTask,

        // Offline & Sync values
        isOffline,
        lastSyncTime,
        refreshData,

        // Auth values
        user,
        session,
        profile,
        loadingAuth,
        farmers,
        selectedFarmer,
        setSelectedFarmer: handleSetSelectedFarmer,
        logout,
        deleteAccount,
        updateProfile,
        selectedProductionYear,
        setSelectedProductionYear: handleSetSelectedProductionYear,

        metrics: {
          adg,
          fcr,
          averageHerdBCS: bcs.averageHerdBCS,
          averageBreedingBCS: bcs.averageBreedingBCS,
          ...repro,
          ...prod,
          ...scores,
        },
      }}
    >
      {children}
    </FarmDataContext.Provider>
  );
};

export const useFarmData = () => {
  const context = useContext(FarmDataContext);
  if (context === undefined) {
    throw new Error('useFarmData must be used within a FarmDataProvider');
  }
  return context;
};
