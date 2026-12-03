import React, { createContext, useContext, useState } from 'react';

export type PolicyModalType =
  | 'shipping'
  | 'returns'
  | 'privacy'
  | 'terms'
  | 'contact'
  | 'support'
  | null;

interface UIContextValue {
  isSearchOpen: boolean;
  isAccountOpen: boolean;
  isMobileNavOpen: boolean;
  activePolicy: PolicyModalType;
  openSearch: () => void;
  closeSearch: () => void;
  openAccount: () => void;
  closeAccount: () => void;
  openMobileNav: () => void;
  closeMobileNav: () => void;
  openPolicy: (policy: PolicyModalType) => void;
  closePolicy: () => void;
}

const UIContext = createContext<UIContextValue | null>(null);

export const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyModalType>(null);

  return (
    <UIContext.Provider
      value={{
        isSearchOpen,
        isAccountOpen,
        isMobileNavOpen,
        activePolicy,
        openSearch: () => setIsSearchOpen(true),
        closeSearch: () => setIsSearchOpen(false),
        openAccount: () => setIsAccountOpen(true),
        closeAccount: () => setIsAccountOpen(false),
        openMobileNav: () => setIsMobileNavOpen(true),
        closeMobileNav: () => setIsMobileNavOpen(false),
        openPolicy: (policy) => setActivePolicy(policy),
        closePolicy: () => setActivePolicy(null),
      }}
    >
      {children}
    </UIContext.Provider>
  );
};

export function useUI(): UIContextValue {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used within UIProvider');
  return ctx;
}
