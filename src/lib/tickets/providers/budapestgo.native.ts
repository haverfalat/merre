import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  MobileWallet,
  importWalletProfile,
  parseWalletProfile,
  type MobileWalletPresentation,
} from 'budapestgo-api/mobile';
import { accountTicketStore, loadTicketFonts, ticketCrypto } from '../platform.native';
import type { TicketProvider, WalletTicket } from '../types';
import { isBudapestGoSupportedRoute } from '../../transit/agency';

const cacheKey = (accountId: string) => `budapestgo-tickets-cache:${accountId}`;

export const budapestGoProvider: TicketProvider = {
  id: 'budapestgo',
  name: 'BudapestGO',
  supportsService: (service) => isBudapestGoSupportedRoute({
    id: service.routeId,
    agency: { id: service.agencyId, name: service.agencyName },
  }),
  loginRoute: '/budapestgo/login',
  reauthenticateRoute: (account) => ({ pathname: '/budapestgo/login', params: { account } }),
  capabilities: [
    'inspector',
    'boarding',
    'nearby',
    'stations',
    'scan',
    'transfer',
    'import',
    'export',
  ],
  identity(payload) {
    const profile = parseWalletProfile(payload);
    return `${profile.installation.applicationId}:${profile.owner?.sub ?? ''}`;
  },
  async importAccount(payload) {
    const profile = await importWalletProfile(payload, ticketCrypto);
    return {
      label: profile.owner.email ?? profile.owner.name ?? 'BudapestGO',
      payload: profile,
    };
  },
  connect(account, persist) {
    const wallet = new MobileWallet({
      profile: account.payload,
      crypto: ticketCrypto,
      persist,
      store: accountTicketStore(account.id, ['boarding-history']),
      historyScope: account.id,
      fonts: loadTicketFonts,
    });
    const presentation = (result: Promise<MobileWalletPresentation>) =>
      result.then((value) => ({ ...value, accountId: account.id }));
    return {
      transfer: (ticketId, options) => wallet.transfer(ticketId, options),
      async tickets(language, onUpdate) {
        const cached = await AsyncStorage.getItem(cacheKey(account.id))
          .then((raw) => (raw ? (JSON.parse(raw) as WalletTicket[]) : []))
          .catch(() => []);
        if (cached.length) onUpdate?.(cached);
        try {
          const fresh = await wallet.tickets(language);
          void AsyncStorage.setItem(cacheKey(account.id), JSON.stringify(fresh)).catch(() => {});
          return fresh;
        } catch (error) {
          if (cached.length) onUpdate?.(cached);
          throw error;
        }
      },
      inspector: (ticketId, language) => presentation(wallet.inspector(ticketId, language)),
      boarding: (ticketId, target, language, options) =>
        presentation(wallet.boarding(ticketId, target, language, options)),
      scan: (ticketId, code, language, options) => presentation(wallet.scan(ticketId, code, language, options)),
      nearby: (latitude, longitude) => wallet.nearby(latitude, longitude),
      stations: () => wallet.stations(),
    };
  },
};
