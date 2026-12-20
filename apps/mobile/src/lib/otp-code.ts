/** The sign-in code in typed, pasted or autofilled text: a whole six-digit number, else its digits. */
export function readOtp(text: string): string {
  return /\b(\d{6})\b/.exec(text)?.[1] ?? text.replace(/\D/g, '').slice(0, 6);
}
