import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { accountsApi } from '../api/accounts.api';
import { useAuth } from './AuthContext';
import type { MgidAccount } from '../types/mgid';

interface AccountContextValue {
  accounts: MgidAccount[];
  selectedClientId: number | undefined;
  setSelectedClientId: (clientId: number | undefined) => void;
  selectedAccount: MgidAccount | undefined;
  isLoading: boolean;
  refetchAccounts: () => void;
}

const AccountContext = createContext<AccountContextValue | undefined>(undefined);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [selectedClientId, setSelectedClientId] = useState<number | undefined>(() => {
    const saved = localStorage.getItem('adbliss_mgid_client_id');
    return saved ? Number(saved) : undefined;
  });

  const { data: accounts = [], isLoading, refetch } = useQuery({
    queryKey: ['mgid-accounts-status'],
    queryFn: () => accountsApi.getStatus(),
    enabled: isAuthenticated,
    retry: false
  });

  useEffect(() => {
    if (accounts.length === 1 && !selectedClientId) {
      setSelectedClientId(accounts[0].clientId);
    } else if (accounts.length > 0 && selectedClientId && !accounts.some((a) => a.clientId === selectedClientId)) {
      setSelectedClientId(accounts[0].clientId);
    }
  }, [accounts, selectedClientId]);

  useEffect(() => {
    if (selectedClientId) {
      localStorage.setItem('adbliss_mgid_client_id', String(selectedClientId));
    } else {
      localStorage.removeItem('adbliss_mgid_client_id');
    }
  }, [selectedClientId]);

  const selectedAccount = accounts.find((a) => a.clientId === selectedClientId) || accounts[0];

  return (
    <AccountContext.Provider
      value={{
        accounts,
        selectedClientId: selectedAccount?.clientId,
        setSelectedClientId,
        selectedAccount,
        isLoading,
        refetchAccounts: refetch
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used within AccountProvider');
  return ctx;
}
