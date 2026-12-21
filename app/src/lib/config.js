import { DEFAULT_PROGRAM_ID } from '@tandem/sdk';
export const DEFAULT_CONFIG = {
  network: 'localnet',
  rpc: 'http://127.0.0.1:8899',
  program: DEFAULT_PROGRAM_ID.toBase58(),
  mint: '',
};
export const RPC_URLS = { localnet: 'http://127.0.0.1:8899', devnet: 'https://api.devnet.solana.com' };
export const NETWORK_NAMES = { demo: 'Interactive demo', localnet: 'Local validator', devnet: 'Solana devnet' };
export function explorerLink(address, network, type = 'address') {
  if (network !== 'devnet') return null;
  return `https://explorer.solana.com/${type}/${encodeURIComponent(address)}?cluster=devnet`;
}
