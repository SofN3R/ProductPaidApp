export const PAYMENT_PROVIDER_CONFIG = Symbol('PAYMENT_PROVIDER_CONFIG');

export interface PaymentProviderConfig {
  url: string;
  publicKey: string;
  privateKey: string;
  integritySecret: string;
}

export function loadPaymentProviderConfig(env: NodeJS.ProcessEnv = process.env): PaymentProviderConfig {
  const required = (name: string): string => {
    const value = env[name]?.trim();
    if (!value) throw new Error(`Missing environment variable ${name}`);
    return value;
  };
  return {
    url: required('PAYMENT_PROVIDER_URL').replace(/\/+$/, ''),
    publicKey: required('PAYMENT_PROVIDER_PUBLIC_KEY'),
    privateKey: required('PAYMENT_PROVIDER_PRIVATE_KEY'),
    integritySecret: required('PAYMENT_PROVIDER_INTEGRITY_SECRET'),
  };
}
