import { AccountType, AppLanguage, AppWorkspaceMode } from '../types';

export interface AccountTypeMeta {
  id: AccountType;
  workspaceMode: AppWorkspaceMode;
  labelFr: string;
  labelEn: string;
  labelAr: string;
  shortLabelFr: string;
  shortLabelEn: string;
  shortLabelAr: string;
  defaultRoleFr: string;
  defaultRoleEn: string;
  summaryFr: string;
  summaryEn: string;
  summaryAr: string;
}

export const ACCOUNT_TYPES_CATALOG: AccountTypeMeta[] = [
  {
    id: 'PARTICULIER',
    workspaceMode: 'explorer',
    labelFr: 'Particulier & Explorateur',
    labelEn: 'Individual Explorer',
    labelAr: 'مستكشف فردي',
    shortLabelFr: 'Particulier',
    shortLabelEn: 'Individual',
    shortLabelAr: 'فردي',
    defaultRoleFr: 'Explorateur Particulier',
    defaultRoleEn: 'Individual Explorer',
    summaryFr: 'Parcs nationaux, sorties, navettes, location matériel & carnet terrain.',
    summaryEn: 'National parks, guided outings, shuttles, gear rental & field logbook.',
    summaryAr: 'الحدائق الوطنية والرحلات والنقل وتأجير المعدات.',
  },
  {
    id: 'COMMERCE',
    workspaceMode: 'store',
    labelFr: 'Commerce & Boutique',
    labelEn: 'Store & Rental Shop',
    labelAr: 'متجر ومعدات',
    shortLabelFr: 'Commerce',
    shortLabelEn: 'Commerce',
    shortLabelAr: 'متجر',
    defaultRoleFr: 'Commerce & Équipementier Outdoor',
    defaultRoleEn: 'Outdoor Store & Gear Partner',
    summaryFr: 'Vente d’équipement, location de tentes/VTT, stocks & suivi commandes.',
    summaryEn: 'Gear sales, tent & bike rentals, inventory & order fulfillment.',
    summaryAr: 'بيع المعدات وتأجير الخيام والدراجات وإدارة الطلبات.',
  },
  {
    id: 'PROFESSION_GUIDE',
    workspaceMode: 'professional',
    labelFr: 'Profession & Guide',
    labelEn: 'Professional & Guide',
    labelAr: 'مرشد ومحترف',
    shortLabelFr: 'Profession (Guide)',
    shortLabelEn: 'Profession (Guide)',
    shortLabelAr: 'مرشد محترف',
    defaultRoleFr: 'Guide & Professionnel Certifié',
    defaultRoleEn: 'Certified Guide & Specialist',
    summaryFr: 'Écoguides ANPN, ornithologues, pisteurs : sorties publiées & réservations.',
    summaryEn: 'ANPN ecoguides, ornithologists & trackers: publish outings & manage bookings.',
    summaryAr: 'المرشدون المعتمدون والخبراء: نشر الرحلات وإدارة الحجوزات.',
  },
];

export function getAccountTypeMeta(accountType?: AccountType): AccountTypeMeta {
  return (
    ACCOUNT_TYPES_CATALOG.find((item) => item.id === accountType) || ACCOUNT_TYPES_CATALOG[0]
  );
}

export function accountTypeToWorkspaceMode(accountType?: AccountType): AppWorkspaceMode {
  return getAccountTypeMeta(accountType).workspaceMode;
}

export function workspaceModeToAccountType(mode: AppWorkspaceMode): AccountType {
  if (mode === 'store') return 'COMMERCE';
  if (mode === 'professional') return 'PROFESSION_GUIDE';
  return 'PARTICULIER';
}

export function getAccountTypeShortLabel(accountType: AccountType | undefined, lang: AppLanguage): string {
  const meta = getAccountTypeMeta(accountType);
  if (lang === 'en') return meta.shortLabelEn;
  if (lang === 'ar') return meta.shortLabelAr;
  return meta.shortLabelFr;
}

export function getAccountTypeLabel(accountType: AccountType | undefined, lang: AppLanguage): string {
  const meta = getAccountTypeMeta(accountType);
  if (lang === 'en') return meta.labelEn;
  if (lang === 'ar') return meta.labelAr;
  return meta.labelFr;
}
