import { requestApi } from "@/shared/lib/api";
import { campaignDetail } from "@/shared/lib/campaigns";
import { reportMetadata } from "@/shared/lib/reports";

type Credentials = { username: string; password: string };
type Expense = { description: string; amountUsdMinor: string; receiptRef: string };
type Operation =
  | { type: "expenses"; expense: Expense }
  | { type: "delivery" }
  | { type: "reports" };

function authHeaders({ username, password }: Credentials) {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  return { Authorization: `Basic ${btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))}` };
}

export async function runOperation(id: string, credentials: Credentials, operation: Operation) {
  const response = await requestApi(`/campaigns/${id}/${operation.type}`, {
    method: "POST",
    headers: authHeaders(credentials),
    body: operation.type === "expenses" ? JSON.stringify(operation.expense) : undefined,
  });
  const body = await response.json();
  return operation.type === "reports"
    ? { report: reportMetadata.parse(body) }
    : { campaign: campaignDetail.parse(body) };
}

export async function downloadPendingReport(id: string, version: number, credentials: Credentials) {
  const response = await requestApi(`/campaigns/${id}/reports/${version}/document`, {
    headers: authHeaders(credentials),
  });
  return response.blob();
}

export async function confirmPublication(id: string, version: number, credentials: Credentials, signature: string) {
  const response = await requestApi(`/campaigns/${id}/reports/${version}/confirm`, {
    method: "POST",
    headers: authHeaders(credentials),
    body: JSON.stringify({ signature }),
  });
  return reportMetadata.parse(await response.json());
}
