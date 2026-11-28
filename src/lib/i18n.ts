import type { LanguageCode } from '../types';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    homePage: string;
    lastReports: string;
    bankTransfer: string;
    depositRequests: string;
    pendingDepositRequests: string;
    listOfBanks: string;
    withdrawalRequests: string;
    pendingWithdrawalRequests: string;
    paymentQueriesProcessing: string;
    listOfPaymentQueriesAgent: string;
    apply: string;
    columnSettings: string;
    autoUpdate: string;
    confirm: string;
    reject: string;
    save: string;
    cancel: string;
    signOut: string;
    noData: string;
  }
> = {
  EN: {
    homePage: 'Home page',
    lastReports: 'Last reports',
    bankTransfer: 'Bank transfer',
    depositRequests: 'Deposit requests',
    pendingDepositRequests: 'Pending deposit requests',
    listOfBanks: 'List of banks',
    withdrawalRequests: 'Withdrawal requests',
    pendingWithdrawalRequests: 'Pending withdrawal requests',
    paymentQueriesProcessing: 'Payment queries processing NEW',
    listOfPaymentQueriesAgent: 'List of payment queries Agent NEW',
    apply: 'APPLY',
    columnSettings: 'COLUMN SETTINGS',
    autoUpdate: 'AutoUpdate',
    confirm: 'Confirm',
    reject: 'Reject',
    save: 'SAVE',
    cancel: 'CANCEL',
    signOut: 'Sign out',
    noData: 'No data',
  },
  AM: {
    homePage: 'መነሻ ገጽ',
    lastReports: 'የቅርብ ጊዜ ሪፖርቶች',
    bankTransfer: 'የባንክ ዝውውር',
    depositRequests: 'የገቢ ጥያቄዎች',
    pendingDepositRequests: 'በመጠባበቅ ላይ ያሉ የገቢ ጥያቄዎች',
    listOfBanks: 'የባንኮች ዝርዝር',
    withdrawalRequests: 'የወጪ ጥያቄዎች',
    pendingWithdrawalRequests: 'በመጠባበቅ ላይ ያሉ የወጪ ጥያቄዎች',
    paymentQueriesProcessing: 'የክፍያ ጥያቄዎች ማስተናገጃ NEW',
    listOfPaymentQueriesAgent: 'የወኪል ክፍያ ጥያቄዎች ዝርዝር NEW',
    apply: 'APPLY',
    columnSettings: 'COLUMN SETTINGS',
    autoUpdate: 'AutoUpdate',
    confirm: 'Confirm',
    reject: 'Reject',
    save: 'SAVE',
    cancel: 'CANCEL',
    signOut: 'ውጣ',
    noData: 'ምንም ውሂብ የለም',
  },
  FR: {
    homePage: 'Accueil',
    lastReports: 'Derniers rapports',
    bankTransfer: 'Virement bancaire',
    depositRequests: 'Demandes de dépôt',
    pendingDepositRequests: 'Demandes de dépôt en attente',
    listOfBanks: 'Liste des banques',
    withdrawalRequests: 'Demandes de retrait',
    pendingWithdrawalRequests: 'Demandes de retrait en attente',
    paymentQueriesProcessing: 'Traitement des requêtes NEW',
    listOfPaymentQueriesAgent: 'Requêtes de paiement Agent NEW',
    apply: 'APPLIQUER',
    columnSettings: 'COLONNES',
    autoUpdate: 'AutoUpdate',
    confirm: 'Confirmer',
    reject: 'Rejeter',
    save: 'ENREGISTRER',
    cancel: 'ANNULER',
    signOut: 'Déconnexion',
    noData: 'Aucune donnée',
  },
  RU: {
    homePage: 'Главная',
    lastReports: 'Последние отчеты',
    bankTransfer: 'Банковский перевод',
    depositRequests: 'Запросы на пополнение',
    pendingDepositRequests: 'Ожидающие пополнения',
    listOfBanks: 'Список банков',
    withdrawalRequests: 'Запросы на вывод',
    pendingWithdrawalRequests: 'Ожидающие выводы',
    paymentQueriesProcessing: 'Обработка платежных запросов NEW',
    listOfPaymentQueriesAgent: 'Список запросов Агент NEW',
    apply: 'ПРИМЕНИТЬ',
    columnSettings: 'НАСТРОЙКА КОЛОНОК',
    autoUpdate: 'Автообновление',
    confirm: 'Подтвердить',
    reject: 'Отклонить',
    save: 'СОХРАНИТЬ',
    cancel: 'ОТМЕНА',
    signOut: 'Выйти',
    noData: 'Нет данных',
  },
};

export function formatAmount(amount: number): string {
  return new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 2,
  })
    .format(amount)
    .replace(/\u202f/g, ' ');
}

export function formatProcessingDuration(minutes: number): string {
  if (minutes < 1) return 'less than 1 minute';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const hLabel = hours === 1 ? 'hour' : 'hours';
  return `${hours} ${hLabel}, ${mins} min`;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
