# ⚡ Next.js 15 + Solana dApp Template

Plantilla base lista para hackathons Web3 en Solana, implementando la arquitectura y stack definidos en [`prompt-planificacion-frontend.md`](https://github.com/kernel-devs-lab/lab/blob/main/prompts/prompt-planificacion-frontend.md).

## 🧱 Stack Tecnológico

- **Framework:** Next.js 15 (App Router, TypeScript)
- **Estilos:** Tailwind CSS v4 con CSS custom properties (`light` / `dark` mode)
- **Wallet:** `@solana/wallet-adapter-react` + `@solana/wallet-adapter-react-ui`
- **Blockchain:** `@solana/web3.js` + `@coral-xyz/anchor`
- **Formularios:** `react-hook-form` + `zod` + `@hookform/resolvers`
- **Data Fetching:** `@tanstack/react-query`
- **UI & Feedback:** `lucide-react` + `sonner`

## 🏗️ Arquitectura

```mermaid
flowchart TD
    A[Usuario / Browser] --> B[App Router Pages]
    B --> C[WalletProvider + QueryClientProvider]
    C --> D[features/auth - WalletButton & useAuth]
    C --> E[features/demo - RHF + Zod + TX]
    E --> F[shared/hooks/useProgram - AnchorProvider]
    F --> G[Solana Devnet RPC]
```

### Estructura de carpetas (basada en features)

```text
src/
├── app/
│   ├── layout.tsx          # Root layout con WalletProvider y Navbar
│   ├── globals.css         # Paleta con variables CSS (--color-*)
│   ├── page.tsx            # Landing page
│   ├── dashboard/page.tsx  # Balance, estado del programa y formulario TX
│   └── history/page.tsx    # Historial de firmas en Devnet
├── features/
│   ├── auth/               # WalletButton (ssr: false) y useAuth
│   └── demo/               # Ejemplo RHF + Zod + Sonner + Historial
├── shared/
│   ├── components/         # Navbar y UI primitives (Button, Card)
│   ├── hooks/              # useProgram, useSolanaBalance
│   ├── lib/                # constants.ts, idl.json
│   └── providers/          # WalletProvider.tsx
└── types/                  # Tipos globales
```

## 🚀 Inicio Rápido

1. Usá esta plantilla desde GitHub (**Use this template**) o clonalo:

```bash
git clone https://github.com/kernel-devs-lab/nextjs-solana-template.git mi-dapp
cd mi-dapp
npm install
```

2. Configurá tus variables de entorno:

```bash
cp .env.example .env.local
```

3. Levantá el servidor de desarrollo:

```bash
npm run dev
```

## 🔧 Personalización para tu Hackathon

- **Paleta de colores:** Editá las variables `--color-*` en `src/app/globals.css`.
- **Programa Anchor:** Reemplazá `src/shared/lib/idl.json` con tu `./target/idl/<programa>.json` y configurá `NEXT_PUBLIC_PROGRAM_ID` en `.env.local`.
- **Nuevas features:** Creá carpetas en `src/features/<tu-feature>/` con `components/`, `hooks/`, `validators/` e `index.ts`.

## ☁️ Deploy en Vercel

```bash
npx vercel --prod
```

Recordá configurar las variables `NEXT_PUBLIC_*` en el panel de Vercel antes de desplegar.
