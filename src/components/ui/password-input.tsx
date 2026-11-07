"use client";

import { useState, type ComponentProps } from "react";
import { Icon } from "@/components/icons";
import { UnderlineInput } from "./field";

type Props = Omit<ComponentProps<typeof UnderlineInput>, "type" | "endAdornment">;

/** Göz ikonlu parola alanı (UnderlineInput + göster/gizle düğmesi). */
export function PasswordInput(props: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <UnderlineInput
      {...props}
      type={visible ? "text" : "password"}
      endAdornment={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Şifreyi gizle" : "Şifreyi göster"}
          aria-pressed={visible}
          className="inline-flex size-8 items-center justify-center text-fg"
        >
          <Icon name={visible ? "eye-off" : "eye"} className="size-4" />
        </button>
      }
    />
  );
}
