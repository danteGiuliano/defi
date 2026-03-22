import Database from 'better-sqlite3';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';
import fs from 'fs';
import path from 'path';
import { ApiKeyRecord, ApiKeyInput } from '../types';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const KEY_LENGTH = 32;

export class DatabaseService {
  private db: Database.Database;
  private encryptionKey: Buffer;
  private cache: Map<string, ApiKeyRecord> = new Map();

  constructor(dbPath: string = './data/api_keys.db') {
    // Asegurar que el directorio existe
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Inicializar base de datos
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');

    // Obtener clave de encriptación del entorno
    const envKey = process.env.ENCRYPTION_KEY;
    if (!envKey) {
      throw new Error('ENCRYPTION_KEY no está configurada en las variables de entorno');
    }

    // Derivar clave de 32 bytes usando scrypt
    this.encryptionKey = scryptSync(envKey, 'defi-hedge-bot-salt', KEY_LENGTH);

    // Crear tabla si no existe
    this.initializeSchema();

    // Cargar datos en caché
    this.loadCache();
  }

  private initializeSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS api_keys (
        id TEXT PRIMARY KEY,
        service_type TEXT NOT NULL CHECK(service_type IN ('uniswap', 'hyperliquid')),
        api_key TEXT,
        api_secret TEXT,
        rpc_url TEXT,
        is_testnet BOOLEAN DEFAULT 0,
        encrypted_at TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }

  private loadCache(): void {
    const rows = this.db.prepare('SELECT * FROM api_keys').all() as ApiKeyRecord[];
    for (const row of rows) {
      const decrypted = this.decryptRecord(row);
      this.cache.set(row.service_type, decrypted);
    }
  }

  private encrypt(text: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.encryptionKey, iv);
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    // Formato: iv:authTag:ciphertext en base64
    return `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
  }

  private decrypt(encryptedText: string): string {
    const parts = encryptedText.split(':');
    if (parts.length !== 3) {
      throw new Error('Formato de texto encriptado inválido');
    }

    const [ivBase64, authTagBase64, ciphertextBase64] = parts;
    const iv = Buffer.from(ivBase64, 'base64');
    const authTag = Buffer.from(authTagBase64, 'base64');
    const ciphertext = Buffer.from(ciphertextBase64, 'base64');

    const decipher = createDecipheriv(ALGORITHM, this.encryptionKey, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  }

  private encryptRecord(record: ApiKeyInput): ApiKeyRecord {
    const now = new Date().toISOString();
    const encryptedRecord: ApiKeyRecord = {
      id: record.id || `key_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      service_type: record.service_type,
      api_key: record.api_key || null,
      api_secret: record.api_secret ? this.encrypt(record.api_secret) : null,
      rpc_url: record.rpc_url || null,
      is_testnet: record.is_testnet ?? false,
      encrypted_at: now,
      created_at: record.created_at || now,
      updated_at: now,
    };
    return encryptedRecord;
  }

  private decryptRecord(record: ApiKeyRecord): ApiKeyRecord {
    return {
      ...record,
      api_secret: record.api_secret ? this.decrypt(record.api_secret) : null,
    };
  }

  async getApiKeys(): Promise<ApiKeyRecord[]> {
    const rows = this.db.prepare('SELECT * FROM api_keys ORDER BY created_at DESC').all() as ApiKeyRecord[];
    return rows.map(row => this.decryptRecord(row));
  }

  async getApiKeyByService(serviceType: 'uniswap' | 'hyperliquid'): Promise<ApiKeyRecord | null> {
    // Verificar caché primero
    const cached = this.cache.get(serviceType);
    if (cached) {
      return cached;
    }

    const row = this.db.prepare('SELECT * FROM api_keys WHERE service_type = ?').get(serviceType) as ApiKeyRecord | undefined;
    if (!row) {
      return null;
    }

    const decrypted = this.decryptRecord(row);
    this.cache.set(serviceType, decrypted);
    return decrypted;
  }

  async getApiKeyById(id: string): Promise<ApiKeyRecord | null> {
    const row = this.db.prepare('SELECT * FROM api_keys WHERE id = ?').get(id) as ApiKeyRecord | undefined;
    if (!row) {
      return null;
    }
    return this.decryptRecord(row);
  }

  async saveApiKey(input: ApiKeyInput): Promise<ApiKeyRecord> {
    const encrypted = this.encryptRecord(input);

    const stmt = this.db.prepare(`
      INSERT INTO api_keys (id, service_type, api_key, api_secret, rpc_url, is_testnet, encrypted_at, created_at, updated_at)
      VALUES (@id, @service_type, @api_key, @api_secret, @rpc_url, @is_testnet, @encrypted_at, @created_at, @updated_at)
    `);

    stmt.run({
      id: encrypted.id,
      service_type: encrypted.service_type,
      api_key: encrypted.api_key,
      api_secret: encrypted.api_secret,
      rpc_url: encrypted.rpc_url,
      is_testnet: encrypted.is_testnet ? 1 : 0,
      encrypted_at: encrypted.encrypted_at,
      created_at: encrypted.created_at,
      updated_at: encrypted.updated_at,
    });

    // Actualizar caché
    const decrypted = this.decryptRecord(encrypted);
    this.cache.set(input.service_type, decrypted);

    return decrypted;
  }

  async updateApiKey(id: string, input: Partial<ApiKeyInput>): Promise<ApiKeyRecord | null> {
    const existing = await this.getApiKeyById(id);
    if (!existing) {
      return null;
    }

    const updates: string[] = [];
    const params: Record<string, unknown> = { id };

    if (input.api_key !== undefined) {
      updates.push('api_key = @api_key');
      params.api_key = input.api_key;
    }

    if (input.api_secret !== undefined && input.api_secret !== null) {
      updates.push('api_secret = @api_secret');
      updates.push('encrypted_at = @encrypted_at');
      params.api_secret = this.encrypt(input.api_secret);
      params.encrypted_at = new Date().toISOString();
    }

    if (input.rpc_url !== undefined) {
      updates.push('rpc_url = @rpc_url');
      params.rpc_url = input.rpc_url;
    }

    if (input.is_testnet !== undefined) {
      updates.push('is_testnet = @is_testnet');
      params.is_testnet = input.is_testnet ? 1 : 0;
    }

    updates.push('updated_at = @updated_at');
    params.updated_at = new Date().toISOString();

    if (updates.length === 0) {
      return existing;
    }

    const query = `UPDATE api_keys SET ${updates.join(', ')} WHERE id = @id`;
    this.db.prepare(query).run(params);

    // Recargar y actualizar caché
    const updated = await this.getApiKeyById(id);
    if (updated) {
      this.cache.set(updated.service_type, updated);
    }

    return updated;
  }

  async deleteApiKey(id: string): Promise<boolean> {
    const existing = await this.getApiKeyById(id);
    if (!existing) {
      return false;
    }

    this.db.prepare('DELETE FROM api_keys WHERE id = ?').run(id);
    this.cache.delete(existing.service_type);

    return true;
  }

  async testConnection(serviceType: 'uniswap' | 'hyperliquid'): Promise<{ success: boolean; message: string }> {
    try {
      const record = await this.getApiKeyByService(serviceType);
      if (!record) {
        return { success: false, message: `No se encontró configuración para ${serviceType}` };
      }

      if (serviceType === 'uniswap') {
        if (!record.rpc_url) {
          return { success: false, message: 'RPC URL no configurada para Uniswap' };
        }

        const { ethers } = await import('ethers');
        const provider = new ethers.JsonRpcProvider(record.rpc_url);
        const network = await provider.getNetwork();

        return {
          success: true,
          message: `Conectado a ${network.name} (chainId: ${network.chainId})`,
        };
      }

      if (serviceType === 'hyperliquid') {
        if (!record.api_secret) {
          return { success: false, message: 'Private key no configurada para Hyperliquid' };
        }

        const { ethers } = await import('ethers');
        const axios = (await import('axios')).default;

        const wallet = new ethers.Wallet(record.api_secret);
        const address = wallet.address;

        const baseUrl = record.is_testnet
          ? 'https://api.hyperliquid-testnet.xyz'
          : 'https://api.hyperliquid.xyz';

        const response = await axios.post(
          baseUrl,
          { type: 'clearinghouseState', user: address },
          { timeout: 10000 }
        );

        if (response.data) {
          return {
            success: true,
            message: `Conectado a Hyperliquid ${record.is_testnet ? 'Testnet' : 'Mainnet'} - Dirección: ${address}`,
          };
        }

        return { success: false, message: 'Respuesta inválida de Hyperliquid API' };
      }

      return { success: false, message: 'Servicio no soportado' };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Error desconocido al probar conexión',
      };
    }
  }

  // Derivar address desde private key para Hyperliquid
  async deriveAddress(privateKey: string): Promise<string> {
    const { ethers } = await import('ethers');
    const cleanKey = privateKey.startsWith('0x') ? privateKey : `0x${privateKey}`;
    const wallet = new ethers.Wallet(cleanKey);
    return wallet.address;
  }

  close(): void {
    this.db.close();
    this.cache.clear();
  }
}

// Instancia singleton
export const databaseService = new DatabaseService();
