export interface PixPayloadInput {
  pixKey: string;
  merchantName: string;
  merchantCity: string;
  amountBRL: number;
  txid?: string;
}

function normalizeAscii(value: string, maxLen: number): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, maxLen);
}

function tlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

/**
 * Standard CRC16-CCITT (polynomial 0x1021, initial value 0xFFFF) required by Pix BR Code.
 */
export function crc16CCITT(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Generates a valid static Pix BR Code ("Pix Copia e Cola") compliant with EMV QRCPS-MPM.
 */
export function generatePixBrCode(input: PixPayloadInput): string {
  const key = input.pixKey.trim();
  const name = normalizeAscii(input.merchantName || 'AGIOTA', 25) || 'AGIOTA';
  const city = normalizeAscii(input.merchantCity || 'SAO PAULO', 15) || 'SAO PAULO';
  const txid = (input.txid || '***').replace(/[^a-zA-Z0-9*]/g, '').slice(0, 25) || '***';

  const merchantAccountInfo = tlv('26', tlv('00', 'BR.GOV.BCB.PIX') + tlv('01', key));
  const amountField =
    Number.isFinite(input.amountBRL) && input.amountBRL > 0
      ? tlv('54', input.amountBRL.toFixed(2))
      : '';
  const additionalData = tlv('62', tlv('05', txid));

  const payloadWithoutCrc =
    tlv('00', '01') +
    merchantAccountInfo +
    tlv('52', '0000') +
    tlv('53', '986') +
    amountField +
    tlv('58', 'BR') +
    tlv('59', name) +
    tlv('60', city) +
    additionalData +
    '6304';

  const crc = crc16CCITT(payloadWithoutCrc);
  return `${payloadWithoutCrc}${crc}`;
}
