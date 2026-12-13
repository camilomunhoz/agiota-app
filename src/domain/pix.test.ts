import { describe, expect, it } from 'vitest';
import { crc16CCITT, generatePixBrCode } from './pix';

describe('Pix BR Code generator', () => {
  it('computes standard CRC16-CCITT', () => {
    // Known test vector: "123456789" -> 0x29B1
    expect(crc16CCITT('123456789')).toBe('29B1');
  });

  it('generates a valid EMV Pix payload with CRC16', () => {
    const code = generatePixBrCode({
      pixKey: 'ela@exemplo.com',
      merchantName: 'Maria José',
      merchantCity: 'São Paulo',
      amountBRL: 246.91,
      txid: 'AGIOTA',
    });

    expect(code.startsWith('000201')).toBe(true);
    expect(code).toContain('BR.GOV.BCB.PIX');
    expect(code).toContain('ela@exemplo.com');
    expect(code).toContain('5406246.91');
    expect(code).toContain('5802BR');
    expect(code).toContain('5910MARIA JOSE');
    expect(code).toContain('6009SAO PAULO');
    expect(code).toMatch(/6304[0-9A-F]{4}$/);

    // Verify self-consistency of CRC16
    const body = code.slice(0, -4);
    const crc = code.slice(-4);
    expect(crc16CCITT(body)).toBe(crc);
  });
});
