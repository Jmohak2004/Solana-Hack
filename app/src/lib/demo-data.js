import { paymentAddress, DEFAULT_PROGRAM_ID, hashInvoice } from "@tandem/sdk";

export const PERSONAS = [
  {
    name: "Alex Morgan",
    initials: "AM",
    address: "GaLyZZ2DKssTrvNnh5EF4hfJbigQSUspWoKfr4oaCNxw",
    color: "sage",
  },
  {
    name: "Studio North",
    initials: "SN",
    address: "8G3Ju4rEzvCeT7facY5qU3RpAvgyeKfjQSLbcbCAgXit",
    color: "violet",
  },
  {
    name: "Mira Patel",
    initials: "MP",
    address: "HBfKpKC8pbHp5AGkiVFQE1NyeiNjsKzhKPGEdWbPSSkC",
    color: "amber",
  },
  {
    name: "Atlas Supply",
    initials: "AS",
    address: "2GmTEdJfh9nicpZzna1PcS38nmBjZ1c2aNMpyCZzc8Hj",
    color: "blue",
  },
];
export const DEMO_MINT = "J4sysUbBvNR1bxkemMCHBBMrkyaHUKa4eRkuRbLjiWDp";
export const DEMO_BALANCE = 25_000_000_000n;

export async function seedDemo(now = Math.floor(Date.now() / 1000)) {
  const specs = [
    {
      title: "Brand identity & design",
      reference: "INV-2026-041",
      person: 1,
      amount: "2400",
      status: "accepted",
      age: 3600 * 5,
      acceptedAge: 1800,
      review: 86400,
      direction: "out",
    },
    {
      title: "December supplier order",
      reference: "PO-1082",
      person: 3,
      amount: "1850",
      status: "funded",
      age: 3600 * 3,
      review: 43200,
      direction: "out",
    },
    {
      title: "Website development",
      reference: "INV-2026-039",
      person: 2,
      amount: "3200",
      status: "settled",
      age: 86400 * 3,
      acceptedAge: 86400 * 2,
      review: 3600,
      direction: "in",
    },
    {
      title: "Equipment deposit",
      reference: "PO-1080",
      person: 3,
      amount: "680",
      status: "cancelled",
      age: 86400 * 2,
      review: 86400,
      direction: "out",
    },
    {
      title: "Marketing consultation",
      reference: "INV-2026-035",
      person: 1,
      amount: "950",
      status: "settled",
      age: 86400 * 4,
      acceptedAge: 86400 * 3,
      review: 3600,
      direction: "out",
    },
    {
      title: "Research & discovery",
      reference: "INV-2026-033",
      person: 2,
      amount: "475",
      status: "expired",
      age: 86400 * 5,
      review: 3600,
      direction: "out",
    },
  ];
  const payments = await Promise.all(
    specs.map(async (spec, index) => {
      const sender =
        PERSONAS[spec.direction === "in" ? spec.person : 0].address;
      const receiver =
        PERSONAS[spec.direction === "in" ? 0 : spec.person].address;
      const nonce = new Uint8Array(16);
      nonce[0] = index + 1;
      const [key] = paymentAddress(sender, nonce, DEFAULT_PROGRAM_ID);
      const invoice = {
        title: spec.title,
        reference: spec.reference,
        description: "Payment for agreed services and deliverables.",
        receiver,
        mint: DEMO_MINT,
        decimals: 6,
        amount: spec.amount,
      };
      const createdAt = now - spec.age,
        acceptedAt = spec.acceptedAge ? now - spec.acceptedAge : 0;
      return {
        address: key.toBase58(),
        sender,
        receiver,
        mint: DEMO_MINT,
        decimals: 6,
        amount: (BigInt(spec.amount) * 1000000n).toString(),
        evidence: await hashInvoice(invoice),
        invoice,
        status: spec.status,
        createdAt,
        acceptDeadline: createdAt + 86400 * 2,
        reviewSeconds: spec.review,
        acceptedAt,
        unlockAt: acceptedAt ? acceptedAt + spec.review : 0,
        finalizedAt: ["settled", "cancelled", "expired"].includes(spec.status)
          ? Math.min(
              now - 600,
              spec.status === "expired"
                ? createdAt + 86400 * 2
                : createdAt + 86400,
            )
          : 0,
        history: [],
        demo: true,
      };
    }),
  );
  return { payments, offset: 0 };
}
