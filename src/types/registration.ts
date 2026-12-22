import type { PixConfig } from 'domain/pix';

export type RegistrationStatus = 'pending' | 'approved' | 'rejected';

export interface Registration {
  id: string;
  name: string;
  /** Digits only; empty when not informed. */
  phone: string;
  status: RegistrationStatus;
  /** Content type of the payment receipt; empty when there is none. */
  receiptType: string;
  createdAt: number | null;
}

export interface SignupSettings {
  open: boolean;
  pix: PixConfig | null;
}
