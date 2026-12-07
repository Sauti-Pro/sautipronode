export type Json = Record<string, any>;

export declare class SautiProError extends Error {
  httpStatus: number;
  /** The API's status, e.g. insufficient_balance, warmup_limit, otp_invalid */
  code: string | null;
  response: Json;
  /** Seconds to wait before trying again, when the API says */
  retryAfter: number | null;
}

export interface SmsOptions { sender_id?: string; send_at?: string; dry_run?: boolean }
export interface WhatsAppOptions { send_at?: string; dry_run?: boolean }
export interface OtpOptions {
  channel?: 'auto' | 'whatsapp' | 'sms' | 'voice';
  length?: number;
  expiry_minutes?: number;
  message?: string;
  sender_id?: string;
  session_id?: string;
  reference?: string;
}

export declare class SautiPro {
  constructor(apiKey: string, options?: { baseUrl?: string; timeout?: number });
  sms(to: string, message: string, opts?: SmsOptions): Promise<Json>;
  whatsapp(sessionId: string, to: string, message: string, opts?: WhatsAppOptions): Promise<Json>;
  whatsappMedia(sessionId: string, to: string, type: 'image' | 'video' | 'audio' | 'document', url: string, opts?: { caption?: string; filename?: string }): Promise<Json>;
  notify(to: string, message: string, opts?: { sender_id?: string; whatsapp_session_id?: string }): Promise<Json>;
  otp: {
    send(to: string, opts?: OtpOptions): Promise<Json & { otp_id: string; expires_at: string }>;
    verify(otpIdOrPhone: string, code: string): Promise<Json & { verified: true }>;
    check(otpIdOrPhone: string, code: string): Promise<boolean>;
  };
  scheduled: { list(query?: Json): Promise<Json>; cancel(scheduledId: string): Promise<Json> };
  account: { balance(): Promise<Json>; details(): Promise<Json> };
  get(path: string, query?: Json): Promise<Json>;
  post(path: string, body?: Json): Promise<Json>;
  request(method: string, path: string, body?: Json): Promise<Json>;
}

export default SautiPro;
