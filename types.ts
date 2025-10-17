
export enum EducationLevel {
  SD = "SD",
  SMP = "SMP",
  SMA = "SMA",
  SMK = "SMK"
}

export enum PedagogicalPractice {
  INQUIRY = "Inkuiri-Discovery Learning",
  PJBL = "Project Based Learning (PjBL)",
  PROBLEM = "Problem Based Learning",
  GAME = "Game Based Learning",
  STATION = "Station Learning"
}

export enum GraduateDimension {
  FAITH = "Keimanan & Ketakwaan",
  CITIZENSHIP = "Kewargaan",
  CRITICAL_REASONING = "Penalaran Kritis",
  CREATIVITY = "Kreativitas",
  COLLABORATION = "Kolaborasi",
  INDEPENDENCE = "Kemandirian",
  HEALTH = "Kesehatan",
  COMMUNICATION = "Komunikasi"
}

export interface FormData {
  schoolName: string;
  teacherName: string;
  teacherNip: string;
  principalName: string;
  principalNip: string;
  educationLevel: EducationLevel | "";
  grade: string;
  subject: string;
  learningOutcomes: string;
  learningObjectives: string;
  subjectMatter: string;
  meetings: number;
  duration: string;
  pedagogicalPractices: PedagogicalPractice[];
  graduateDimensions: GraduateDimension[];
}
