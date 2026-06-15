export const ROOT_ROUTES = {
  SIGN_IN: 'SignIn',
  STUDENT_AREA: 'StudentArea',
  VISITOR_AREA: 'VisitorArea',
} as const;

export const STUDENT_ROUTES = {
  HOME: 'Home',
  CHECK_IN: 'CheckIn',
  WORKOUT: 'Workout',
  FINANCIAL: 'Financial',
  PROFILE: 'Profile',
  ABOUT: 'About',
} as const;

export const STUDENT_WORKOUT_ROUTES = {
  HOME: 'WorkoutHome',
  ATTENDANCE_HISTORY: 'AttendanceHistory',
  PAR_Q: 'ParQ',
} as const;

export const STUDENT_CLASS_ROUTES = {
  LIST: 'Reservations',
  DETAILS: 'ClassDetails',
} as const;

export const STUDENT_CONTRACT_ROUTES = {
  LIST: 'FinancialOverview',
  DETAILS: 'ContractDetails',
} as const;

export const VISITOR_ROUTES = {
  HOME: 'VisitorHome',
  PLANS: 'VisitorPlans',
  ABOUT: 'About',
} as const;
