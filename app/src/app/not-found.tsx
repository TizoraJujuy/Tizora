import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-3 rounded-panel bg-muted p-6">
      <h1 className="text-2xl font-bold">No encontramos la página</h1>
      <Link href="/" className="action action-secondary">
        Volver a campañas
      </Link>
    </div>
  );
}
