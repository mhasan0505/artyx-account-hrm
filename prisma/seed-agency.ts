import { PrismaPg } from '@prisma/adapter-pg'
import {
  AccountType,
  PaymentMethod,
  PrismaClient,
  UserRole,
} from '@prisma/client'
import bcrypt from 'bcryptjs'
import 'dotenv/config'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

/**
 * Clean production bootstrap for Artyx Digital Agency ERP.
 * Seeds ONLY essential configuration (HQ outlet, Super Admin login,
 * payment methods, tax rates, chart of accounts, departments, salary components,
 * and base settings) with ZERO dummy clients, projects, invoices, partners, or balances.
 */
async function seedAgency() {
  console.log('Bootstrapping Artyx Digital clean production foundation...')

  // 1. Agency HQ Outlet
  const hq = await prisma.outlet.upsert({
    where: { code: 'HQ' },
    update: {
      name: 'Artyx Digital',
      logo: '/logo-mark.png',
    },
    create: {
      name: 'Artyx Digital',
      code: 'HQ',
      logo: '/logo-mark.png',
      address: 'Dhaka, Bangladesh',
      phone: '',
      email: 'admin@artyxdigital.com',
      slogan: 'Agency Operations & Financial ERP',
      openTime: '10:00',
      closeTime: '19:00',
    },
  })
  console.log(`Outlet ready: ${hq.name}`)

  // 2. Super Admin User
  const defaultPassword = process.env.ADMIN_INITIAL_PASSWORD || 'ArtyxAdmin2026!'
  const defaultPin = process.env.ADMIN_INITIAL_PIN || '1234'
  const hashedPassword = await bcrypt.hash(defaultPassword, 12)
  const hashedPin = await bcrypt.hash(defaultPin, 12)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@artyxdigital.com' },
    update: {
      name: 'Artyx Admin',
      password: hashedPassword,
      pin: hashedPin,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
      outletId: hq.id,
    },
    create: {
      name: 'Artyx Admin',
      email: 'admin@artyxdigital.com',
      password: hashedPassword,
      pin: hashedPin,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
      outletId: hq.id,
    },
  })
  console.log(`Super Admin ready: ${admin.email}`)

  // 3. Payment Methods
  const paymentMethods = [
    { method: PaymentMethod.CASH, label: 'Cash', sortOrder: 1 },
    { method: PaymentMethod.CARD, label: 'Card', sortOrder: 2 },
    { method: PaymentMethod.BKASH, label: 'bKash', sortOrder: 3 },
    { method: PaymentMethod.NAGAD, label: 'Nagad', sortOrder: 4 },
    { method: PaymentMethod.ROCKET, label: 'Rocket', sortOrder: 5 },
    { method: PaymentMethod.BANK_TRANSFER, label: 'Bank Transfer', sortOrder: 6 },
    { method: PaymentMethod.CREDIT, label: 'Credit', sortOrder: 7 },
  ]
  for (const pm of paymentMethods) {
    await prisma.paymentMethodConfig.upsert({
      where: { method: pm.method },
      update: {},
      create: pm,
    })
  }
  console.log('Payment methods ready')

  // 4. Tax Rates
  await prisma.taxRate.upsert({
    where: { id: 'tax-zero' },
    update: {},
    create: {
      id: 'tax-zero',
      name: 'Tax Exempt (0%)',
      rate: 0,
      isDefault: true,
    },
  })
  await prisma.taxRate.upsert({
    where: { id: 'tax-vat-15' },
    update: {},
    create: {
      id: 'tax-vat-15',
      name: 'VAT 15%',
      rate: 15,
      isDefault: false,
    },
  })
  console.log('Tax rates ready')

  // 5. Chart of Accounts
  const accounts = [
    // Assets
    { code: '1000', name: 'Current Assets', type: AccountType.ASSET },
    { code: '1100', name: 'Cash in Hand', type: AccountType.ASSET, parentCode: '1000' },
    { code: '1110', name: 'Mobile Financial Services (MFS)', type: AccountType.ASSET, parentCode: '1000' },
    { code: '1200', name: 'Bank Accounts', type: AccountType.ASSET, parentCode: '1000' },
    { code: '1300', name: 'Accounts Receivable', type: AccountType.ASSET, parentCode: '1000' },
    { code: '1500', name: 'Fixed Assets', type: AccountType.ASSET },
    { code: '1510', name: 'Accumulated Depreciation', type: AccountType.ASSET, parentCode: '1500' },
    // Liabilities
    { code: '2000', name: 'Current Liabilities', type: AccountType.LIABILITY },
    { code: '2100', name: 'Accounts Payable', type: AccountType.LIABILITY, parentCode: '2000' },
    { code: '2200', name: 'Client Retainer Deposits', type: AccountType.LIABILITY, parentCode: '2000' },
    { code: '2210', name: 'Accrued Payroll', type: AccountType.LIABILITY, parentCode: '2000' },
    { code: '2300', name: 'Tax Payable (VAT)', type: AccountType.LIABILITY, parentCode: '2000' },
    // Equity
    { code: '3000', name: 'Owner Equity', type: AccountType.EQUITY },
    { code: '3100', name: 'Retained Earnings', type: AccountType.EQUITY, parentCode: '3000' },
    { code: '3200', name: 'Opening Balance Equity', type: AccountType.EQUITY, parentCode: '3000' },
    // Income
    { code: '4000', name: 'Revenue', type: AccountType.INCOME },
    { code: '4200', name: 'Service Revenue', type: AccountType.INCOME, parentCode: '4000' },
    { code: '4300', name: 'Other Income', type: AccountType.INCOME, parentCode: '4000' },
    // Expenses
    { code: '5000', name: 'Direct Project Costs', type: AccountType.EXPENSE },
    { code: '5200', name: 'Operating Expenses', type: AccountType.EXPENSE },
    { code: '5210', name: 'Salaries & Wages', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5220', name: 'Rent', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5230', name: 'Utilities', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5240', name: 'Internet & Software Subscriptions', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5250', name: 'Office Supplies', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5260', name: 'Marketing & Advertising', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5270', name: 'Transportation', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5280', name: 'Repair & Maintenance', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5290', name: 'MFS Charges', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5291', name: 'Bank Charges', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5299', name: 'Miscellaneous Expense', type: AccountType.EXPENSE, parentCode: '5200' },
    { code: '5320', name: 'Depreciation Expense', type: AccountType.EXPENSE, parentCode: '5200' },
  ]

  const accountIdMap: Record<string, string> = {}
  for (const acc of accounts.filter(a => !('parentCode' in a))) {
    const created = await prisma.chartOfAccount.upsert({
      where: { code: acc.code },
      update: {},
      create: { code: acc.code, name: acc.name, type: acc.type },
    })
    accountIdMap[acc.code] = created.id
  }
  for (const acc of accounts.filter(a => 'parentCode' in a)) {
    const parentId = accountIdMap[(acc as { parentCode: string }).parentCode]
    const created = await prisma.chartOfAccount.upsert({
      where: { code: acc.code },
      update: {},
      create: { code: acc.code, name: acc.name, type: acc.type, parentId },
    })
    accountIdMap[acc.code] = created.id
  }
  console.log(`Chart of Accounts ready (${accounts.length} accounts)`)

  // 6. Agency Departments
  const departments = [
    'Engineering & Software',
    'Performance Marketing & SEO',
    'Creative & UI/UX Design',
    'Operations & Finance',
  ]
  for (const name of departments) {
    await prisma.department.upsert({
      where: { name },
      update: {},
      create: { name },
    })
  }
  console.log('Agency departments ready')

  // 7. Salary Components
  const salaryComponents = [
    { name: 'Basic Salary', type: 'EARNING' },
    { name: 'House Rent Allowance', type: 'EARNING' },
    { name: 'Medical Allowance', type: 'EARNING' },
    { name: 'Transport Allowance', type: 'EARNING' },
    { name: 'Provident Fund', type: 'DEDUCTION' },
    { name: 'Income Tax', type: 'DEDUCTION' },
    { name: 'Advance Recovery', type: 'DEDUCTION' },
  ]
  for (const comp of salaryComponents) {
    await prisma.salaryComponent.upsert({
      where: { name: comp.name },
      update: {},
      create: { name: comp.name, type: comp.type },
    })
  }
  console.log('Salary components ready')

  // 8. Core Settings
  const settings = [
    { key: 'store_name', value: 'Artyx Digital' },
    { key: 'store_currency', value: 'BDT' },
    { key: 'store_currency_symbol', value: '৳' },
    { key: 'default_tax_rate_id', value: 'tax-zero' },
  ]
  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    })
  }
  console.log('Core settings ready')

  console.log('Clean bootstrap complete (0 dummy records).')
}

seedAgency()
  .catch(e => {
    console.error('Bootstrap error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
