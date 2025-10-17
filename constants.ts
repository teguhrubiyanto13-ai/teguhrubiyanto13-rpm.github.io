
import { EducationLevel, PedagogicalPractice, GraduateDimension } from './types';

export const EDUCATION_LEVELS = [
  { value: EducationLevel.SD, label: "SD (Sekolah Dasar)" },
  { value: EducationLevel.SMP, label: "SMP (Sekolah Menengah Pertama)" },
  { value: EducationLevel.SMA, label: "SMA (Sekolah Menengah Atas)" },
  { value: EducationLevel.SMK, label: "SMK (Sekolah Menengah Kejuruan)" },
];

export const GRADES: Record<EducationLevel, string[]> = {
  [EducationLevel.SD]: ["1", "2", "3", "4", "5", "6"],
  [EducationLevel.SMP]: ["7", "8", "9"],
  [EducationLevel.SMA]: ["10", "11", "12"],
  [EducationLevel.SMK]: ["10", "11", "12", "13"],
};

export const PEDAGOGICAL_PRACTICES = Object.values(PedagogicalPractice);
export const GRADUATE_DIMENSIONS = Object.values(GraduateDimension);
