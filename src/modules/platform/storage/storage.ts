/**
 * Contrato de almacenamiento de la plataforma.
 * Día 1 solo hay implementación local; S3 entra después sin tocar a los
 * módulos que ya usen esta interfaz.
 */

export interface PutResult {
  key: string;
  url: string;
}

export interface StorageAdapter {
  /** Guarda `data` y devuelve una URL utilizable por la app. */
  put(key: string, data: Uint8Array, contentType: string): Promise<PutResult>;
  /** Lee un objeto; lanza si no existe. */
  get(key: string): Promise<Uint8Array>;
  /** Borra un objeto; no falla si ya no existe. */
  delete(key: string): Promise<void>;
}
