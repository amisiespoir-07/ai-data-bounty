'use client';

import { useMemo } from 'react';
import { Program } from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
import { useAnchorProvider } from './useAnchorProvider';
import idl from '@/lib/idl.json';

const PROGRAM_ID = new PublicKey('G1t1JfGR8P1izstt5NcWJ3h8Zzsan4Yrd5bR4LQKtihK');

/**
 * Custom hook to get the Anchor program instance
 * Uses the provider from useAnchorProvider
 */
export function useProgram() {
  const provider = useAnchorProvider();

  const program = useMemo(() => {
    if (!provider) {
      return null;
    }

    return new Program(idl as any, PROGRAM_ID, provider);
  }, [provider]);

  return program;
}
