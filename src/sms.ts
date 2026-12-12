// How many text messages a link takes. GSM-7 texts hold 160 characters (153 each when split);
// any other character switches the whole message to UCS-2 (70, or 67 each when split).
const GSM7 = '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM7_EXT = '^{}\\[~]|€'; // these cost two characters each

export function smsCount(text: string): { chars: number; messages: number; unicode: boolean } {
  let chars = 0;
  let unicode = false;
  for (const ch of text) {
    if (GSM7.includes(ch)) chars += 1;
    else if (GSM7_EXT.includes(ch)) chars += 2;
    else unicode = true;
  }
  if (unicode) {
    const n = [...text].length;
    return { chars: n, messages: n <= 70 ? 1 : Math.ceil(n / 67), unicode };
  }
  return { chars, messages: chars <= 160 ? 1 : Math.ceil(chars / 153), unicode };
}
