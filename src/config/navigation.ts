export type NavItem = {
  label: string;
  href: string;
  children?: NavItem[];
};

/** Mega menü ve footer buradan beslenir (Faz 3'te doldurulur). */
export const navigation: NavItem[] = [];
