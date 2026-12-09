"use client";

import React, { createContext, useContext } from "react";
import { PublicLegalNavItemDto, resolvePrivacyPolicyHref } from "@/lib/api/legalPages";

interface PublicLegalPagesContextValue {
  legalPages: PublicLegalNavItemDto[];
  privacyHref: string | null;
}

const PublicLegalPagesContext = createContext<PublicLegalPagesContextValue>({
  legalPages: [],
  privacyHref: null,
});

export const PublicLegalPagesProvider: React.FC<{
  legalPages: PublicLegalNavItemDto[];
  children: React.ReactNode;
}> = ({ legalPages, children }) => {
  const privacyHref = resolvePrivacyPolicyHref(legalPages);
  return (
    <PublicLegalPagesContext.Provider value={{ legalPages, privacyHref }}>
      {children}
    </PublicLegalPagesContext.Provider>
  );
};

export function usePublicLegalPages(): PublicLegalPagesContextValue {
  return useContext(PublicLegalPagesContext);
}
