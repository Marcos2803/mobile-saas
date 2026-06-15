import { STUDENT_CLASS_ROUTES, STUDENT_CONTRACT_ROUTES, STUDENT_WORKOUT_ROUTES } from '../../core/navigation/routes';

export type WorkoutStackParamList = {
  [STUDENT_WORKOUT_ROUTES.HOME]: undefined;
  [STUDENT_CLASS_ROUTES.LIST]: undefined;
  [STUDENT_CLASS_ROUTES.DETAILS]: {
    classId: number;
    classTitle?: string;
  };
  [STUDENT_WORKOUT_ROUTES.ATTENDANCE_HISTORY]: undefined;
  [STUDENT_WORKOUT_ROUTES.PAR_Q]: undefined;
};

export type FinancialStackParamList = {
  [STUDENT_CONTRACT_ROUTES.LIST]: undefined;
  [STUDENT_CONTRACT_ROUTES.DETAILS]: undefined;
};

export type ClassesStackParamList = WorkoutStackParamList;
export type ContractsStackParamList = FinancialStackParamList;
