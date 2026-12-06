import QRCode from 'qrcode';

export interface QrSvgData {
  viewSize: number;
  path: string;
}

export function buildQrSvgData(url: string, quiet = 4): QrSvgData {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'Q' });
  const size = qr.modules.size;
  const viewSize = size + quiet * 2;
  const pathParts: string[] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (qr.modules.get(r, c)) {
        pathParts.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
  }

  return {
    viewSize,
    path: pathParts.join(''),
  };
}
