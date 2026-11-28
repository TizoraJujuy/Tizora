"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import {
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import { useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { getExplorerUrl } from "@/shared/lib/constants";
import {
  demoTxSchema,
  type DemoTxFormValues,
} from "../validators/demo.schema";

export function DemoTxForm() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction, connected } = useWallet();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DemoTxFormValues>({
    resolver: zodResolver(demoTxSchema),
    mode: "onChange",
    defaultValues: {
      recipient: "",
      amountSol: 0.01,
    },
  });

  const onSubmit = async (values: DemoTxFormValues) => {
    if (!connected || !publicKey) {
      toast.error("Conectá tu wallet antes de enviar una transacción.");
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading("Firmando y enviando transacción...");

    try {
      const tx = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: new PublicKey(values.recipient),
          lamports: Math.round(values.amountSol * LAMPORTS_PER_SOL),
        })
      );

      const signature = await sendTransaction(tx, connection);
      await connection.confirmTransaction(signature, "confirmed");

      toast.success("Transacción confirmada en Devnet", {
        id: toastId,
        action: {
          label: "Ver en Explorer",
          onClick: () => window.open(getExplorerUrl(signature), "_blank"),
        },
      });

      await queryClient.invalidateQueries({ queryKey: ["solana-balance"] });
      await queryClient.invalidateQueries({ queryKey: ["tx-history"] });
      reset();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Error al enviar la transacción.";
      toast.error(message, { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card
      title="Enviar transacción de prueba (Devnet)"
      description="Ejemplo con React Hook Form + Zod + Solana Web3.js + Sonner. Reemplazá este formulario por las instrucciones de tu programa Anchor."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label
            htmlFor="recipient"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Dirección de destino
          </label>
          <input
            id="recipient"
            type="text"
            placeholder="Ej: 11111111111111111111111111111111"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            {...register("recipient")}
          />
          {errors.recipient && (
            <p className="mt-1 text-xs text-destructive">
              {errors.recipient.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="amountSol"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Monto (SOL)
          </label>
          <input
            id="amountSol"
            type="number"
            step="0.001"
            min="0.001"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            {...register("amountSol", { valueAsNumber: true })}
          />
          {errors.amountSol && (
            <p className="mt-1 text-xs text-destructive">
              {errors.amountSol.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          isLoading={isSubmitting}
          disabled={!connected}
          className="w-full"
        >
          <Send className="h-4 w-4" />
          {connected ? "Enviar SOL en Devnet" : "Conectá tu wallet para enviar"}
        </Button>
      </form>
    </Card>
  );
}
