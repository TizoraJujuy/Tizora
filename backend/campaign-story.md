# Campañas STORY | propuesta de integración P1

La extensión se basa en `main` y reutiliza `Campaign`, `School`, `AppUser`, `CampaignImage` y la lista de espera. El modelo de rendición y los estados financieros se conservan. Los recursos estimados se guardan por separado de `Expense`.

## Modelo y migración

Se agrega `campaign_resources` y columnas opcionales para el contenido, la revisión y la versión editorial en `campaigns`, y para posición editorial, texto alternativo y epígrafe en `campaign_images`. La actualización aditiva usa el `ddl-auto: update` existente. Los registros previos con estado editorial nulo siguen siendo públicos. La meta del seed se conserva en 50000 centavos y su aporte inicial en 45000.

STORY tiene un ciclo editorial independiente: `DRAFT → PENDING_REVIEW → PUBLISHED`, con retorno por `CHANGES_REQUESTED`. El propietario de una escuela verificada puede editar antes de enviar. Solo administración decide la revisión. El servicio serializa mutaciones sobre la campaña, verifica su versión y asigna aportes en espera al publicar. El presupuesto se calcula como la suma exacta de subtotales en centavos. Las fotos reutilizan PostgreSQL y el límite de entrada de 2 MiB del servidor. Para STORY se aceptan PNG y JPEG de hasta 6000 px por lado y 20 MP, se recodifican sin metadatos y su lado mayor se limita a 1920 px. Hay un banner, una foto de descripción, una de cierre y hasta cuatro de galería.

## Punto a acordar con frontend e integración

El panel escolar actual crea campañas públicas mediante `POST /api/v1/campaigns` con `goalMinor` definido por la escuela. Cambiar ese endpoint para devolver un borrador y calcular la meta a partir de recursos rompería el flujo actual. El editor STORY necesita un alta privada separada, además de lectura autenticada, revisión y carga por posición. El contrato vigente sigue documentado en [docs/api-contract.md](../docs/api-contract.md).

La propuesta parte de las rutas privadas bajo `/api/v1/school/campaigns` y `/api/v1/admin/campaigns`. Antes de exponerlas, acordar rutas, errores, campos de versión y autorización de las vistas previas. El JSON propuesto para edición sería:

```json
{
  "rowVersion": 2,
  "templateKey": "STORY",
  "title": "Mejoras para nuestra escuela rural",
  "summary": "Queremos mejorar las condiciones de aprendizaje.",
  "description": "Necesitamos mantenimiento y equipamiento.",
  "expectedImpact": "Un espacio adecuado para aprender.",
  "closingMessage": "Gracias por acompañarnos.",
  "resources": [
    {
      "name": "Reparación de ventanas",
      "quantity": 2,
      "unitLabel": "servicio",
      "unitCostMinor": "10000",
      "sortOrder": 0
    }
  ]
}
```

Para la lectura pública, la propuesta conserva `goalMinor`, `creditedMinor`, `status`, `timeline` y `report`, y añade contenido editorial, `publicationStatus`, recursos con `id` y `subtotalMinor`, e imágenes con `slot`, orden, texto alternativo, epígrafe y URL. El motivo de revisión se sirve únicamente en la vista privada. Los importes siguen siendo strings de enteros. Este PR prepara el servicio interno y las guardas públicas. La conexión HTTP, el JSON definitivo y el editor piden revisión cruzada.
