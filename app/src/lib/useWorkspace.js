import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Connection, PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import {
  TandemClient,
  hashInvoice,
  parseAmount,
  randomNonce,
  validateDeadline,
  verifyInvoice,
} from "@tandem/sdk";
import { Buffer } from "buffer";
import { DEFAULT_CONFIG, validateNetwork, verifyNetwork } from "./config.js";
import {
  createDemoPayment,
  demoBalance,
  transitionDemo,
} from "./demo-engine.js";
import { DEMO_MINT, PERSONAS, seedDemo } from "./demo-data.js";
import { load, save } from "./storage.js";
import { connectWallet } from "./wallet.js";

export function useWorkspace() {
  const [mode, setMode] = useState("demo");
  const [config, setConfig] = useState(() => load("config", DEFAULT_CONFIG));
  const [demo, setDemo] = useState(() => load("demo"));
  const [persona, setPersona] = useState(PERSONAS[0].address);
  const [wallet, setWallet] = useState(null);
  const [chainPayments, setChainPayments] = useState([]);
  const [chainBalance, setChainBalance] = useState(null);
  const [chainDecimals, setChainDecimals] = useState(null);
  const [evidence, setEvidence] = useState(() => load("evidence", {}));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const refreshVersion = useRef(0);
  const [clock, setClock] = useState(() => Math.floor(Date.now() / 1000));
  const actor = mode === "demo" ? persona : wallet?.publicKey.toBase58();
  const now = clock + (mode === "demo" ? (demo?.offset ?? 0) : 0);
  const client = useMemo(() => {
    try {
      validateNetwork(config);
      return new TandemClient(
        new Connection(config.rpc, "confirmed"),
        config.program,
      );
    } catch {
      return null;
    }
  }, [config.rpc, config.program, config.network]);

  useEffect(() => {
    const id = setInterval(() => setClock(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!demo)
      seedDemo()
        .then(setDemo)
        .catch((e) => setError(e.message));
  }, [demo]);
  useEffect(() => {
    if (demo) save("demo", demo);
  }, [demo]);
  useEffect(() => {
    save("config", config);
  }, [config]);
  useEffect(() => {
    save("evidence", evidence);
  }, [evidence]);
  useEffect(() => {
    if (!wallet?.provider?.on) return;
    const disconnected = () => setWallet(null);
    const changed = () => setWallet(null);
    wallet.provider.on("disconnect", disconnected);
    wallet.provider.on("accountChanged", changed);
    return () => {
      wallet.provider.removeListener?.("disconnect", disconnected);
      wallet.provider.removeListener?.("accountChanged", changed);
    };
  }, [wallet]);

  const refresh = useCallback(async () => {
    if (!wallet || !client || mode !== "live") return;
    const version = ++refreshVersion.current;
    const current = () => version === refreshVersion.current;
    setError("");
    try {
      await verifyNetwork(client.connection, config.network);
      const program = await client.connection.getAccountInfo(
        client.programId,
        "confirmed",
      );
      if (!program?.executable)
        throw new Error(
          "Tandem program is not deployed at this address on the selected network. Check network settings.",
        );
      const list = await client.paymentsFor(wallet.publicKey);
      const mintCache = new Map();
      const decimalsFor = async (mint) => {
        if (!mintCache.has(mint))
          mintCache.set(mint, client.tokenDecimals(mint));
        return mintCache.get(mint);
      };
      const scope = `${config.network}:${config.program}`;
      const withEvidence = await Promise.all(
        list.map(async (p) => {
          const stored = evidence[`${scope}:${p.address}`];
          return {
            ...p,
            decimals: await decimalsFor(p.mint),
            invoice:
              stored && (await verifyInvoice(stored, p.evidence))
                ? stored
                : null,
          };
        }),
      );
      if (!current()) return;
      setChainPayments(withEvidence);
      if (config.mint) {
        const decimals = await decimalsFor(config.mint);
        if (!current()) return;
        const ata = getAssociatedTokenAddressSync(
          new PublicKey(config.mint),
          wallet.publicKey,
        );
        const token = await client.connection.getAccountInfo(ata, "confirmed");
        const amount = token
          ? (await client.connection.getTokenAccountBalance(ata, "confirmed"))
              .value.amount
          : "0";
        if (!current()) return;
        setChainDecimals(decimals);
        setChainBalance(amount);
      } else {
        setChainDecimals(null);
        setChainBalance(null);
      }
    } catch (e) {
      if (current()) {
        setError(e.message);
        setChainPayments([]);
        setChainBalance(null);
        setChainDecimals(null);
      }
    }
  }, [wallet, client, mode, config, evidence]);
  useEffect(() => {
    setChainPayments([]);
    setChainBalance(null);
    setChainDecimals(null);
  }, [wallet, client, mode, config.mint]);
  useEffect(() => {
    if (mode !== "live") return;
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, 15000);
    return () => {
      clearInterval(timer);
      refreshVersion.current++;
    };
  }, [refresh, mode]);

  const payments =
    mode === "demo"
      ? (demo?.payments ?? []).filter(
          (p) => p.sender === actor || p.receiver === actor,
        )
      : chainPayments;
  const balance =
    mode === "demo"
      ? demoBalance(demo?.payments ?? [], actor).toString()
      : chainBalance;
  const decimals = mode === "demo" ? 6 : chainDecimals;

  async function execute(task) {
    setBusy(true);
    setError("");
    try {
      return await task();
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setBusy(false);
    }
  }
  async function fund(form) {
    return execute(async () => {
      if (!actor) throw new Error("Connect a wallet first");
      if (mode === "demo") {
        const p = await createDemoPayment(demo.payments, form, actor, now);
        setDemo((prev) => ({ ...prev, payments: [p, ...prev.payments] }));
        return p.address;
      }
      if (!client || !wallet)
        throw new Error("Configure a valid network and connect your wallet");
      await verifyNetwork(client.connection, config.network);
      const receiver = new PublicKey(form.receiver).toBase58();
      if (receiver === actor) throw new Error("Choose a different recipient");
      const decimals = await client.tokenDecimals(form.mint);
      const invoice = { ...form, receiver, decimals };
      const amount = parseAmount(form.amount, decimals);
      validateDeadline(form.acceptDeadline, now);
      const digest = await hashInvoice(invoice);
      const { transaction, payment } = client.funding({
        sender: actor,
        receiver,
        mint: form.mint,
        terms: {
          nonce: randomNonce(),
          evidence: Buffer.from(digest, "hex"),
          amount,
          acceptDeadline: form.acceptDeadline,
          reviewSeconds: form.reviewSeconds,
        },
      });
      await client.send(transaction, wallet);
      const address = payment.toBase58();
      setEvidence((prev) => ({
        ...prev,
        [`${config.network}:${config.program}:${address}`]: invoice,
      }));
      return address;
    });
  }
  async function action(payment, name) {
    return execute(async () => {
      if (mode === "demo") {
        setDemo((prev) => ({
          ...prev,
          payments: prev.payments.map((p) =>
            p.address === payment.address
              ? transitionDemo(p, name, actor, now)
              : p,
          ),
        }));
        return null;
      }
      if (!client || !wallet) throw new Error("Connect your wallet first");
      await verifyNetwork(client.connection, config.network);
      const fresh = await client.payment(payment.address);
      const signature = await client.send(
        client.action(name, actor, fresh),
        wallet,
      );
      await refresh();
      return signature;
    });
  }
  async function connect(provider) {
    return execute(async () => {
      setWallet(await connectWallet(provider));
      setMode("live");
    });
  }
  function disconnect() {
    wallet?.provider.disconnect?.();
    setWallet(null);
  }
  async function resetDemo() {
    setDemo(await seedDemo());
    setPersona(PERSONAS[0].address);
  }
  function advance(seconds) {
    setDemo(
      (prev) => prev && { ...prev, offset: prev.offset + Math.max(0, seconds) },
    );
  }
  function switchMode(value) {
    setError("");
    setMode(value);
  }
  async function attachEvidence(payment, invoice) {
    if (!(await verifyInvoice(invoice, payment.evidence)))
      throw new Error("Invoice does not match the on-chain commitment");
    setEvidence((prev) => ({
      ...prev,
      [`${config.network}:${config.program}:${payment.address}`]: invoice,
    }));
  }
  return {
    mode,
    setMode: switchMode,
    config,
    setConfig,
    actor,
    persona,
    setPersona,
    wallet,
    connect,
    disconnect,
    payments,
    balance,
    decimals,
    now,
    fund,
    action,
    refresh,
    busy,
    error,
    clearError: () => setError(""),
    resetDemo,
    advance,
    attachEvidence,
    mint: mode === "demo" ? DEMO_MINT : config.mint,
  };
}
