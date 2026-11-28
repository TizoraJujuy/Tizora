import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-3 py-4">
      <h1 className="text-2xl font-bold">No encontramos la página</h1>
      <Link href="/" className="inline-flex min-h-11 items-center text-primary hover:underline">
        Volver a campañas
      </Link>
    </div>
  );
}
