import { z } from "zod";
import { PublicKey } from "@solana/web3.js";

export const demoTxSchema = z.object({
  recipient: z
    .string()
    .trim()
    .min(1, "La dirección de destino es obligatoria.")
    .refine(
      (val) => {
        try {
          new PublicKey(val);
          return true;
        } catch {
          return false;
        }
      },
      { message: "Ingresá una dirección pública de Solana válida." }
    ),
  amountSol: z
    .number("Ingresá un monto numérico válido.")
    .positive("El monto debe ser mayor a 0.")
    .max(10, "Máximo 10 SOL por transacción de prueba en Devnet."),
});

export type DemoTxFormValues = z.infer<typeof demoTxSchema>;
