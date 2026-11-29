import { bearer } from "@/features/auth/auth";
import { requestApi } from "@/shared/lib/api";
import { campaignDetail } from "@/shared/lib/campaigns";
import { reportMetadata } from "@/shared/lib/reports";

type Expense = { description: string; amountUsdMinor: string; receiptRef: string };
type Operation =
  | { type: "expenses"; expense: Expense }
  | { type: "delivery" }
  | { type: "reports" };

export async function runOperation(id: string, token: string, operation: Operation) {
  const response = await requestApi(`/campaigns/${id}/${operation.type}`, {
    method: "POST",
    headers: bearer(token),
    body: operation.type === "expenses" ? JSON.stringify(operation.expense) : undefined,
  });
  const body = await response.json();
  return operation.type === "reports"
    ? { report: reportMetadata.parse(body) }
    : { campaign: campaignDetail.parse(body) };
}

export async function downloadPendingReport(id: string, version: number, token: string) {
  const response = await requestApi(`/campaigns/${id}/reports/${version}/document`, {
    headers: bearer(token),
  });
  return response.blob();
}

export async function confirmPublication(id: string, version: number, token: string, signature: string) {
  const response = await requestApi(`/campaigns/${id}/reports/${version}/confirm`, {
    method: "POST",
    headers: bearer(token),
    body: JSON.stringify({ signature }),
  });
  return reportMetadata.parse(await response.json());
}
