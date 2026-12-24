/* Banco: cuentas, depósitos, retiradas, préstamos e intereses por días de juego */
import { t, round2, escapeHTML, randomId, worldTime, secondsPerDay, setting } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity } from "../core/events.js";
import { getObject, saveObject } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { getOwnedActor } from "./forge.js";

/** Estructura: { accounts: { actorId: { balance, loans: [{ id, principal, rate, since, due }] } }, lastTick } */
export function getBank() {
  const b = getObject("bank");
  b.accounts ??= {};
  return b;
}

export function account(bank, actorId) {
  bank.accounts[actorId] ??= { balance: 0, loans: [] };
  return bank.accounts[actorId];
}

registerHandler("bankDeposit", async ({ actorUuid, amount }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  amount = round2(Math.abs(Number(amount) || 0));
  if (!amount) return;
  const A = adapter();
  if (A.getFunds(actor) + 0.001 < amount) throw new Error(t("Errors.NotEnoughFunds"));
  await A.adjustFunds(actor, -amount);
  const bank = getBank();
  const acc = account(bank, actor.id);
  acc.balance = round2(acc.balance + amount);
  await saveObject("bank", bank);
  await chat(t("Bank.Deposited", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, amount: A.formatMoney(amount) }), { actor });
});

registerHandler("bankWithdraw", async ({ actorUuid, amount }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  amount = round2(Math.abs(Number(amount) || 0));
  const bank = getBank();
  const acc = account(bank, actor.id);
  if (!amount || acc.balance + 0.001 < amount) throw new Error(t("Errors.NotEnoughBalance"));
  acc.balance = round2(acc.balance - amount);
  await saveObject("bank", bank);
  await adapter().adjustFunds(actor, amount);
  await chat(t("Bank.Withdrawn", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, amount: adapter().formatMoney(amount) }), { actor });
});

registerHandler("bankRepay", async ({ actorUuid, loanId, amount }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const bank = getBank();
  const acc = account(bank, actor.id);
  const loan = acc.loans.find(l => l.id === loanId);
  if (!loan) throw new Error(t("Errors.NotFound"));
  amount = round2(Math.min(Math.abs(Number(amount) || 0), loan.principal));
  const A = adapter();
  if (A.getFunds(actor) + 0.001 < amount) throw new Error(t("Errors.NotEnoughFunds"));
  await A.adjustFunds(actor, -amount);
  loan.principal = round2(loan.principal - amount);
  if (loan.principal <= 0) acc.loans = acc.loans.filter(l => l.id !== loanId);
  await saveObject("bank", bank);
  await chat(t("Bank.Repaid", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, amount: A.formatMoney(amount) }), { actor });
});

/** GM: conceder un préstamo (el dinero va al personaje). */
export async function grantLoan(actor, amount, rate, days) {
  const bank = getBank();
  const acc = account(bank, actor.id);
  const now = worldTime();
  acc.loans.push({ id: randomId(), principal: round2(amount), rate: Number(rate) || 0, since: now, due: days ? now + days * secondsPerDay() : null });
  await saveObject("bank", bank);
  await adapter().adjustFunds(actor, amount);
  await chat(t("Bank.LoanGranted", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, amount: adapter().formatMoney(amount), rate }), { actor });
  await logActivity("bank", t("Bank.LoanGranted", { actor: escapeHTML(actor.name), amount: adapter().formatMoney(amount), rate }));
}

/** GM: aplica intereses por cada periodo transcurrido (en días de juego). */
export async function bankTick() {
  const bank = getBank();
  const now = worldTime();
  const periodDays = Number(setting("bankPeriodDays")) || 30;
  const period = periodDays * secondsPerDay();
  bank.lastTick ??= now;
  const periods = Math.floor((now - bank.lastTick) / period);
  if (periods <= 0) return;
  const depositRate = (Number(setting("bankInterest")) || 0) / 100;
  for (const acc of Object.values(bank.accounts)) {
    acc.balance = round2(acc.balance * (1 + depositRate) ** periods);
    for (const loan of acc.loans ?? []) loan.principal = round2(loan.principal * (1 + (Number(loan.rate) || 0) / 100) ** periods);
  }
  bank.lastTick += periods * period;
  await saveObject("bank", bank);
}

export async function clientBank(action, actor, amount, loanId = null) {
  { const { guard } = await import("./phases.js"); if (!guard("bank")) return null; }
  const map = { deposit: "bankDeposit", withdraw: "bankWithdraw", repay: "bankRepay" };
  return call(map[action], { actorUuid: actor.uuid, amount, loanId });
}
