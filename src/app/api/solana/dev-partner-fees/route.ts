import { NextResponse } from "next/server";
import BN from "bn.js";
import { Connection, PublicKey } from "@solana/web3.js";
import { DynamicBondingCurveClient } from "@meteora-ag/dynamic-bonding-curve-sdk";
import { SOLANA_RPC_URL } from "@/lib/solana/meteora-dbc";

const OFFICIAL_DEV_WALLET = "BvvZCiaKHXw3aDPTbK5KLVWd2M7oxezpMDwxDRu5d7Aj";
const POOLS = [
  { label: "$VIRALPAY", pool: "DcTtowHyfx8etEby6G2PBbMnW86u6xY5r8A8Uy1Ejas6" },
  { label: "$TEST", pool: "UNQJn7zbGy1dnrqjVvfBgooKxdLZaSERp2kQigQjb1j" },
];

export async function GET() {
  try {
    const connection = new Connection(SOLANA_RPC_URL, "confirmed");
    const client = new DynamicBondingCurveClient(connection, "confirmed");
    const items = [];
    for (const entry of POOLS) {
      try {
        const m = await client.state.getPoolFeeMetrics(new PublicKey(entry.pool));
        items.push({
          ...entry,
          partnerSol: Number(m.current.partnerQuoteFee.toString()) / 1e9,
          creatorSol: Number(m.current.creatorQuoteFee.toString()) / 1e9,
        });
      } catch {
        items.push({ ...entry, partnerSol: 0, creatorSol: 0 });
      }
    }
    return NextResponse.json({ pools: items, rpcUrl: SOLANA_RPC_URL });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load partner fees" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      payerPubkey?: string;
      poolAddress?: string;
    };

    if (body.payerPubkey?.trim() !== OFFICIAL_DEV_WALLET) {
      return NextResponse.json(
        { error: "Connect your official Dev Wallet (BvvZ...d7Aj) to claim partner fees." },
        { status: 403 }
      );
    }

    if (!body.poolAddress) {
      return NextResponse.json({ error: "poolAddress is required." }, { status: 400 });
    }

    const connection = new Connection(SOLANA_RPC_URL, "confirmed");
    const client = new DynamicBondingCurveClient(connection, "confirmed");
    const poolPubkey = new PublicKey(body.poolAddress);
    const devPubkey = new PublicKey(OFFICIAL_DEV_WALLET);

    const metrics = await client.state.getPoolFeeMetrics(poolPubkey);
    const partnerLamports = metrics.current.partnerQuoteFee;
    if (partnerLamports.isZero()) {
      return NextResponse.json(
        { error: "No partner fees accrued on this pool." },
        { status: 400 }
      );
    }

    const tx = await client.partner.claimPartnerTradingFee({
      feeClaimer: devPubkey,
      payer: devPubkey,
      pool: poolPubkey,
      maxBaseAmount: new BN(0),
      maxQuoteAmount: partnerLamports,
      receiver: devPubkey,
    });

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
    tx.feePayer = devPubkey;

    return NextResponse.json({
      transactionBase64: tx
        .serialize({ requireAllSignatures: false, verifySignatures: false })
        .toString("base64"),
      amountSol: Number(partnerLamports.toString()) / 1e9,
      rpcUrl: SOLANA_RPC_URL,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to build partner fee claim tx" },
      { status: 400 }
    );
  }
}
