import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Compass,
  Eye,
  FileCheck2,
  Globe,
  Handshake,
  HeartHandshake,
  Lock,
  School,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { Card } from "@/shared/components/ui/Card";

export const metadata: Metadata = {
  title: "Sobre nosotros | Tizora",
  description:
    "Misión, visión, filosofía organizacional, ámbitos de actuación, objetivos estratégicos 2027, políticas y estrategias clave de Tizora.",
};

const values = [
  {
    title: "Transparencia verificable",
    description:
      "Garantizamos trazabilidad financiera y documental de extremo a extremo mediante auditoría pública.",
    icon: ShieldCheck,
  },
  {
    title: "Accesibilidad",
    description:
      "Conectamos a donantes e instituciones educativas sin exigir conocimientos técnicos complejos.",
    icon: Handshake,
  },
  {
    title: "Equidad educativa",
    description:
      "Priorizamos el acceso a recursos de escuelas rurales históricamente postergadas.",
    icon: School,
  },
  {
    title: "Responsabilidad institucional",
    description:
      "Validamos rigurosamente cada campaña, presupuesto y entrega antes y después de su ejecución.",
    icon: FileCheck2,
  },
];

const actionAreas = [
  {
    area: "Financiamiento a Escuelas Rurales",
    impact:
      "Visibilización global de necesidades concretas (libros, conectividad, insumos) con seguimiento público en tiempo real.",
    beneficiary: "Escuelas rurales y estudiantes",
    icon: School,
  },
  {
    area: "Certificación Documental Verificable",
    impact:
      "Registro de huellas criptográficas (SHA-256) y custodia programada (escrow) en la red Solana para garantizar integridad.",
    beneficiary: "Donantes individuales e instituciones",
    icon: ShieldCheck,
  },
  {
    area: "Infraestructura SaaS y API para ONG",
    impact:
      "Herramientas digitales de gestión de campañas, reportes financieros y automatización de rendiciones de cuentas.",
    beneficiary: "ONG, fundaciones y plataformas de terceros",
    icon: Globe,
  },
  {
    area: "Programas de Impacto Corporativo (RSE)",
    impact:
      "Financiamiento patrocinado, campañas de matching donations e informes de impacto verificables.",
    beneficiary: "Empresas y socios comerciales",
    icon: Building2,
  },
];

const transparencyCycle = [
  {
    step: "01",
    title: "Validación Institucional",
    description:
      "Verificamos la identidad de la escuela, sus responsables y el presupuesto solicitado.",
  },
  {
    step: "02",
    title: "Aporte Híbrido",
    description:
      "Los donantes contribuyen mediante medios de pago locales o USDC con total claridad sobre comisiones.",
  },
  {
    step: "03",
    title: "Ejecución y Rendición Documental",
    description:
      "Se adquieren los recursos y se cargan comprobantes cuya huella digital se registra en Solana.",
  },
  {
    step: "04",
    title: "Confirmación de Impacto",
    description:
      "La escuela acredita la recepción física de los bienes y se publica el cierre de campaña.",
  },
];

const strategicObjectives = [
  {
    metric: "15 escuelas · 1S 2027",
    description:
      "Validar e incorporar 15 escuelas rurales verificadas del norte argentino durante el primer semestre de 2027, asegurando que el 100 % de sus campañas publiquen presupuestos auditados y evidencias de recepción.",
  },
  {
    metric: "USD 50.000/mes · 2027",
    description:
      "Alcanzar un volumen acumulado de USD 50.000 mensuales en donaciones procesadas (combinando canales tradicionales y USDC en Solana) hacia el cierre de 2027, con una tasa de rendición documental verificada superior al 98 %.",
  },
  {
    metric: "20 ONG · 3 Empresas",
    description:
      "Adquirir 20 organizaciones institucionales (ONG y fundaciones) suscriptas al plan SaaS Profesional y 3 empresas patrocinadoras activas en programas de RSE durante 2027, alcanzando el punto de equilibrio operativo mensual (USD 1.800).",
  },
  {
    metric: "API pública · 2S 2027",
    description:
      "Desplegar y comercializar la API pública de certificación documental y trazabilidad durante el segundo semestre de 2027, integrando al menos 5 plataformas externas de crowdfunding o auditoría social.",
  },
  {
    metric: "35 % recurrencia · 2027",
    description:
      "Incrementar la fidelización de benefactores logrando que al menos el 35 % de los donantes individuales realicen más de una contribución anual mediante el sistema de reconocimiento e insignias verificables para finales de 2027.",
  },
];

const policies = [
  {
    title: "Política de Verificación Institucional",
    description:
      "Ninguna campaña podrá publicarse sin acreditación previa de identidad institucional, validación documental del presupuesto y designación de un responsable físico que confirme la recepción de los bienes.",
  },
  {
    title: "Política de Transparencia Financiera",
    description:
      "Todo donante conocerá de forma desglosada, antes de confirmar su operación, el importe neto destinado a la institución, el costo de procesamiento financiero y la tarifa de servicio de la plataforma.",
  },
  {
    title: "Política de Privacidad y Protección de Menores",
    description:
      "Queda estrictamente prohibido almacenar datos personales de estudiantes, credenciales o fotografías sensibles en la blockchain pública; solo se registrarán on-chain identificadores públicos, estados de campaña, montos en USDC y hashes SHA-256.",
  },
  {
    title: "Política de Independencia de Beneficios",
    description:
      "Las recompensas comerciales ofrecidas por empresas aliadas serán financiadas exclusivamente por los patrocinadores, sin descontar bajo ningún concepto recursos destinados a las escuelas.",
  },
];

const keyStrategies = [
  {
    title: "Adopción Progresiva (Piloto Local → Escala Global)",
    description:
      "Iniciar la operación en escuelas rurales del norte argentino para validar procesos en entornos de baja conectividad antes de escalar regionalmente en Latinoamérica.",
  },
  {
    title: "Abstracción Tecnológica (Web 2.0 + Web 3.0)",
    description:
      "Mantener una experiencia de usuario tradicional e intuitiva mientras Solana y los contratos inteligentes en Rust/Anchor garantizan la inmutabilidad en segundo plano.",
  },
  {
    title: "Sostenibilidad Comercial B2B",
    description:
      "Priorizar ingresos recurrentes mediante suscripciones SaaS, licenciamiento de API y patrocinios corporativos, garantizando un acceso gratuito permanente para escuelas vulnerables.",
  },
  {
    title: "Mitigación de Volatilidad",
    description:
      "Utilizar USDC como activo principal en campañas on-chain para proteger el valor real de los presupuestos escolares.",
  },
];

export default function AboutPage() {
  return (
    <div className="space-y-14 py-4">
      {/* Encabezado */}
      <section className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/60 px-3 py-1 text-xs font-medium text-muted-foreground">
          <Compass className="h-3.5 w-3.5 text-primary" />
          <span>Planeación Estratégica Institucional</span>
        </div>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Sobre Tizora
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          <strong className="text-foreground">Doná a una escuela, seguí el impacto.</strong>{" "}
          Construimos una infraestructura híbrida para que cada aporte destinado a
          escuelas rurales y organizaciones educativas sea cercano, seguro y
          verificable de principio a fin.
        </p>
      </section>

      {/* Misión y Visión */}
      <section className="grid gap-6 md:grid-cols-2">
        <Card className="border-primary/30 bg-muted/35">
          <div className="flex items-center gap-2 text-primary">
            <Target className="h-5 w-5" />
            <h2 className="text-lg font-semibold text-foreground">
              Nuestra Misión
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Democratizar el financiamiento social mediante una infraestructura
            híbrida que permite realizar donaciones de forma cercana, segura y
            verificable, conectando las necesidades reales de escuelas rurales y
            organizaciones educativas con personas y empresas dispuestas a
            impulsar su desarrollo.
          </p>
        </Card>

        <Card className="border-primary/30 bg-muted/35">
          <div className="flex items-center gap-2 text-primary">
            <Eye className="h-5 w-5" />
            <h2 className="text-lg font-semibold text-foreground">
              Nuestra Visión (Horizonte 2030)
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Consolidarnos hacia <strong className="text-foreground">2030</strong>{" "}
            como la infraestructura global de referencia en financiamiento social y
            verificación de impacto en Latinoamérica y el mundo, siendo el estándar
            de confianza utilizado por instituciones educativas, ONG, empresas y
            plataformas externas para transformar cada aporte en resultados
            comprobables.
          </p>
        </Card>
      </section>

      {/* Filosofía Organizacional */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Filosofía Organizacional
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Principios que guían cada campaña, validación y rendición pública.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card title="Credo Institucional">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Creemos que la solidaridad global solo alcanza su verdadero potencial
              cuando la confianza no depende de promesas, sino de evidencia
              verificable. Cada aporte, sin importar su tamaño, debe transformarse
              en un impacto tangible en la educación de quienes más lo necesitan.
            </p>
          </Card>

          <Card title="Compromiso ante la Sociedad">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Reducir la brecha de financiamiento educativo en escuelas rurales e
              instituciones vulnerables, eliminando barreras tecnológicas y
              geográficas para que los recursos lleguen de forma íntegra y
              documentada a los estudiantes.
            </p>
          </Card>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ title, description, icon: Icon }) => (
            <Card key={title} className="p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-base font-semibold">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Qué Hacemos */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Qué Hacemos · Ámbitos de Actuación
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Cuatro líneas de acción integradas sobre una misma arquitectura verificable.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {actionAreas.map(({ area, impact, beneficiary, icon: Icon }) => (
            <Card key={area} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-primary">
                  <Icon className="h-4 w-4" />
                  <h3 className="text-base font-semibold text-foreground">
                    {area}
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {impact}
                </p>
              </div>
              <p className="mt-4 border-t border-border/50 pt-3 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Beneficiario:</span>{" "}
                {beneficiary}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Cómo Lo Hacemos */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Cómo Lo Hacemos
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Modelo híbrido (Web 2.0 + Web 3.0) y prioridades competitivas.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card title="Modelo Organizacional">
            <p className="text-sm leading-relaxed text-muted-foreground">
              <strong className="text-foreground">
                Liderazgo de Producto + Intimidad con el Cliente:
              </strong>{" "}
              combinamos una arquitectura tecnológica Web 2.0 + Web 3.0 de
              vanguardia con un acompañamiento cercano y accesible para escuelas
              sin conocimientos técnicos.
            </p>
          </Card>

          <Card title="Prioridades Competitivas">
            <ol className="space-y-2 text-sm text-muted-foreground">
              <li>
                <strong className="text-foreground">1. Fiabilidad y Transparencia:</strong>{" "}
                Auditoría pública on-chain y validación física off-chain.
              </li>
              <li>
                <strong className="text-foreground">2. Flexibilidad de Participación:</strong>{" "}
                Coexistencia de monedas locales (fiat) y stablecoins (USDC) sin exigir billeteras cripto al público general.
              </li>
              <li>
                <strong className="text-foreground">3. Trazabilidad Post-Donación:</strong>{" "}
                Seguimiento completo desde el aporte hasta la confirmación de recepción en el aula.
              </li>
            </ol>
          </Card>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {transparencyCycle.map(({ step, title, description }) => (
            <Card key={step} className="p-5">
              <span className="font-mono text-xs font-semibold text-primary">
                PASO {step}
              </span>
              <h3 className="mt-2 text-base font-semibold">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Objetivos Estratégicos 2027 */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Objetivos Estratégicos (Horizonte 2027)
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {strategicObjectives.map(({ metric, description }) => (
            <Card key={metric} className="p-5">
              <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-primary">
                {metric}
              </span>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Políticas Corporativas y Estrategias Clave */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Políticas Corporativas"
          description="Reglas obligatorias de resguardo, transparencia y privacidad."
        >
          <ul className="space-y-4">
            {policies.map(({ title, description }) => (
              <li key={title} className="flex items-start gap-2.5 text-sm">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-semibold text-foreground">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card
          title="Estrategias Clave"
          description="Pilares de crecimiento, abstracción tecnológica y sostenibilidad."
        >
          <ul className="space-y-4">
            {keyStrategies.map(({ title, description }) => (
              <li key={title} className="flex items-start gap-2.5 text-sm">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-semibold text-foreground">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* CTA final */}
      <Card className="flex flex-col items-start justify-between gap-4 bg-muted/40 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <HeartHandshake className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              ¿Querés ver Tizora en acción?
            </h2>
            <p className="text-sm text-muted-foreground">
              Explorá las campañas activas, simulá un aporte o verificá una rendición publicada en Solana Devnet.
            </p>
          </div>
        </div>
        <Link
          href="/#campanas"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-primary/90 active:scale-[0.98]"
        >
          Ver campañas
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Card>
    </div>
  );
}
