// Minimal types for @paystack/inline-js (the package ships no declarations).
// We only use `resumeTransaction` to render a popup for a transaction the API
// already initialised server-side (so amount/metadata stay server-controlled).
declare module '@paystack/inline-js' {
  export interface PaystackTransaction {
    reference: string;
    status?: string;
    message?: string;
    transaction?: string;
  }

  export interface ResumeTransactionOptions {
    onSuccess?: (transaction: PaystackTransaction) => void;
    onCancel?: () => void;
    onError?: (error: unknown) => void;
    onLoad?: (response: unknown) => void;
  }

  export default class PaystackPop {
    resumeTransaction(accessCode: string, options?: ResumeTransactionOptions): void;
    newTransaction(options: Record<string, unknown>): void;
    cancelTransaction(id?: string): void;
  }
}
