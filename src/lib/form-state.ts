/** `useActionState` ile kullanılan sunucu action'larının ortak durum tipi. */
export type FormState = {
  ok?: boolean;
  /** Alan adı → ilk hata mesajı (`_` = forma ait genel hata). */
  errors?: Record<string, string>;
  message?: string;
  /** Doğrulama hatasında girilen değerler (React 19 formu action sonrası sıfırlar → geri doldurmak için). */
  values?: Record<string, string>;
};

export const initialFormState: FormState = {};
