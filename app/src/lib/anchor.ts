import { Program, AnchorProvider } from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
import idl from './idl.json';

const PROGRAM_ID = new PublicKey('G1t1JfGR8P1izstt5NcWJ3h8Zzsan4Yrd5bR4LQKtihK');

export function getProgram(provider: AnchorProvider) {
  return new Program(idl as any, PROGRAM_ID, provider);
}
