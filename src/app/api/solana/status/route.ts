import { NextResponse } from "next/server";
import {
  METEORA_DBC_PROGRAM_ID,
  SOLANA_CLUSTER,
  SOLANA_RPC_URL,
  getCreatorAuthorityKeypair,
  getMeteoraConfigPubkey,
  isMeteoraDbcEnabled,
} from "@/lib/solana/meteora-dbc";

export async function GET() {
  const configPubkey = getMeteoraConfigPubkey();
  const authority = getCreatorAuthorityKeypair();

  return NextResponse.json({
    cluster: SOLANA_CLUSTER,
    rpcUrl: SOLANA_RPC_URL,
    programId: METEORA_DBC_PROGRAM_ID,
    meteoraEnabled: isMeteoraDbcEnabled(),
    configPubkey: configPubkey?.toBase58() ?? null,
    creatorAuthorityPubkey: authority?.publicKey.toBase58() ?? null,
    adapterMode: isMeteoraDbcEnabled() ? "meteora-dbc" : "simulated",
  });
}
