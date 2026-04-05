// utils/crypto/FieldEncryption.ts
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const FIELD_KEY = Buffer.from(process.env.FIELD_ENCRYPTION_KEY!, 'hex'); // 32 bytes

export function encryptField(value: string): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-gcm', FIELD_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Format : iv:tag:data (tout en base64)
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptField(value: string): string {
  const [ivB64, tagB64, dataB64] = value.split(':');
  const iv = Buffer.from(ivB64!, 'base64');
  const tag = Buffer.from(tagB64!, 'base64');
  const data = Buffer.from(dataB64!, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', FIELD_KEY, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}