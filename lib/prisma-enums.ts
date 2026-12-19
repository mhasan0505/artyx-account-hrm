// Client-safe Prisma enum values so client components do not pull the
// @prisma/client runtime and WASM query compiler into client/SSR bundles.

export const UserRole = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  CASHIER: 'CASHIER',
  TECHNICIAN: 'TECHNICIAN',
  ACCOUNTANT: 'ACCOUNTANT',
  HR: 'HR',
} as const
export type UserRole = (typeof UserRole)[keyof typeof UserRole]

export const PaymentMethod = {
  CASH: 'CASH',
  CARD: 'CARD',
  BKASH: 'BKASH',
  NAGAD: 'NAGAD',
  ROCKET: 'ROCKET',
  BANK_TRANSFER: 'BANK_TRANSFER',
  CREDIT: 'CREDIT',
  CHEQUE: 'CHEQUE',
} as const
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod]

export const AttendanceStatus = {
  PRESENT: 'PRESENT',
  ABSENT: 'ABSENT',
  LATE: 'LATE',
  HALF_DAY: 'HALF_DAY',
  HOLIDAY: 'HOLIDAY',
  ON_LEAVE: 'ON_LEAVE',
} as const
export type AttendanceStatus =
  (typeof AttendanceStatus)[keyof typeof AttendanceStatus]

export const AdjustmentType = {
  CORRECTION: 'CORRECTION',
  BONUS_ADDON: 'BONUS_ADDON',
  DEDUCTION_ADDON: 'DEDUCTION_ADDON',
} as const
export type AdjustmentType =
  (typeof AdjustmentType)[keyof typeof AdjustmentType]

export const CredentialCategory = {
  DOMAIN: 'DOMAIN',
  HOSTING: 'HOSTING',
  CMS_ADMIN: 'CMS_ADMIN',
  DATABASE: 'DATABASE',
  SOCIAL_MEDIA: 'SOCIAL_MEDIA',
  API_KEY: 'API_KEY',
  ENV_VARIABLES: 'ENV_VARIABLES',
  OTHER: 'OTHER',
} as const
export type CredentialCategory =
  (typeof CredentialCategory)[keyof typeof CredentialCategory]
