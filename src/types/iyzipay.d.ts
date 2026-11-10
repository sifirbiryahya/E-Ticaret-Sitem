/**
 * `iyzipay@2.0.71` yerel tip bildirimi (paket tip içermez; @types/iyzipay eklenmedi — sürüm kilidi).
 * Yalnız kullandığımız yüzey; yanıtlar `unknown` benzeri bırakılır ve `lib/payments/iyzico-result.ts`
 * içinde doğrulanır.
 */
declare module "iyzipay" {
  type Callback = (error: unknown, result: Record<string, unknown> | undefined) => void;
  type Params = Record<string, unknown>;

  interface IyzipayConfig {
    apiKey: string;
    secretKey: string;
    uri: string;
  }

  class Iyzipay {
    constructor(config: IyzipayConfig);
    checkoutFormInitialize: { create(params: Params, callback: Callback): void };
    checkoutForm: { retrieve(params: Params, callback: Callback): void };
    cancel: { create(params: Params, callback: Callback): void };
    refund: { create(params: Params, callback: Callback): void };
  }

  export = Iyzipay;
}
